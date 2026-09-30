from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    snapshots = relationship("Snapshot", back_populates="user", cascade="all, delete-orphan")


class Snapshot(Base):
    """One entry in a user's credit history. Every update to financial data adds a row."""

    __tablename__ = "snapshots"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    credit_score = Column(Integer, nullable=False)
    monthly_income = Column(Float, nullable=False)
    monthly_expenses = Column(Float, nullable=False)
    monthly_emi = Column(Float, nullable=False)
    credit_limit = Column(Float, nullable=False)
    credit_used = Column(Float, nullable=False)
    missed_payments = Column(Integer, default=0, nullable=False)
    dti_ratio = Column(Float, nullable=False)          # percent
    utilization = Column(Float, nullable=False)        # percent
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)

    user = relationship("User", back_populates="snapshots")


class Advice(Base):
    __tablename__ = "advice"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
    snapshot_id = Column(Integer, ForeignKey("snapshots.id"), nullable=False)
    payload = Column(Text, nullable=False)              # JSON string
    source = Column(String(20), nullable=False)         # "gemini" | "fallback"
    created_at = Column(DateTime(timezone=True), default=utcnow)
