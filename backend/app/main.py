import json
import os
from datetime import datetime, timezone

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

load_dotenv()

from . import ai, auth, models, schemas, services  # noqa: E402
from .database import Base, engine, get_db  # noqa: E402

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Credit Assistant API", version="1.0.0")

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _history(db: Session, user_id: int) -> list[models.Snapshot]:
    stmt = (
        select(models.Snapshot)
        .where(models.Snapshot.user_id == user_id)
        .order_by(models.Snapshot.created_at, models.Snapshot.id)
    )
    return list(db.scalars(stmt))


# ---------- Auth ----------

@app.post("/api/auth/register", response_model=schemas.TokenOut, status_code=201)
def register(body: schemas.RegisterIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.scalar(select(models.User).where(models.User.email == email)):
        raise HTTPException(409, "An account with this email already exists")
    user = models.User(name=body.name.strip(), email=email, password_hash=auth.hash_password(body.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"access_token": auth.create_token(user.id), "user": user}


@app.post("/api/auth/login", response_model=schemas.TokenOut)
def login(body: schemas.LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(models.User).where(models.User.email == body.email.lower()))
    if not user or not auth.verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Email or password is incorrect")
    return {"access_token": auth.create_token(user.id), "user": user}


@app.get("/api/auth/me", response_model=schemas.UserOut)
def me(user: models.User = Depends(auth.get_current_user)):
    return user


# ---------- Financial data ----------

@app.put("/api/financials")
def save_financials(
    body: schemas.FinancialsIn,
    user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db),
):
    """Add a new snapshot. DTI and utilisation are calculated here, never trusted from the client."""
    previous = _history(db, user.id)
    snap = models.Snapshot(
        user_id=user.id,
        **body.model_dump(),
        dti_ratio=services.compute_dti(body.monthly_emi, body.monthly_income),
        utilization=services.compute_utilization(body.credit_used, body.credit_limit),
        created_at=datetime.now(timezone.utc),
    )
    db.add(snap)
    db.commit()
    db.refresh(snap)
    delta = snap.credit_score - previous[-1].credit_score if previous else None
    return {"snapshot": services.snapshot_to_dict(snap), "delta": delta}


@app.get("/api/financials/history")
def history(user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    return [services.snapshot_to_dict(s) for s in _history(db, user.id)]


@app.get("/api/dashboard")
def dashboard(user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    snaps = _history(db, user.id)
    if not snaps:
        return {"has_data": False, "user": {"name": user.name}}

    latest = snaps[-1]
    prev = snaps[-2] if len(snaps) > 1 else None
    return {
        "has_data": True,
        "user": {"name": user.name},
        "latest": services.snapshot_to_dict(latest),
        "delta": latest.credit_score - prev.credit_score if prev else None,
        "points_to_excellent": max(services.EXCELLENT_THRESHOLD - latest.credit_score, 0),
        "utilization_breakdown": {
            "used": latest.credit_used,
            "available": max(latest.credit_limit - latest.credit_used, 0),
        },
        "bottlenecks": services.find_bottlenecks(latest),
        "history": [
            {"id": s.id, "credit_score": s.credit_score, "utilization": s.utilization,
             "dti_ratio": s.dti_ratio, "created_at": s.created_at.isoformat()}
            for s in snaps
        ],
    }


# ---------- AI advisor ----------

def _advice_out(row: models.Advice, latest_id: int) -> dict:
    return {
        "id": row.id,
        "source": row.source,
        "created_at": row.created_at.isoformat(),
        "stale": row.snapshot_id != latest_id,
        **json.loads(row.payload),
    }


@app.post("/api/advice")
async def generate_advice(user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    snaps = _history(db, user.id)
    if not snaps:
        raise HTTPException(400, "Add your financial details first")
    latest = snaps[-1]

    try:
        result, source = await ai.ask_gemini(user.name, latest), "gemini"
    except ai.AIUnavailable:
        result, source = services.fallback_advice(latest), "fallback"

    row = models.Advice(user_id=user.id, snapshot_id=latest.id, payload=json.dumps(result), source=source)
    db.add(row)
    db.commit()
    db.refresh(row)
    return _advice_out(row, latest.id)


@app.get("/api/advice/latest")
def latest_advice(user: models.User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    row = db.scalar(
        select(models.Advice).where(models.Advice.user_id == user.id).order_by(models.Advice.id.desc())
    )
    latest = db.scalar(
        select(models.Snapshot).where(models.Snapshot.user_id == user.id).order_by(models.Snapshot.id.desc())
    )
    if not row or not latest:
        return None
    return _advice_out(row, latest.id)


@app.get("/api/health")
def health():
    return {"status": "ok"}
