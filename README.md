# Credit Assistant

Track and improve your credit health (CIBIL 300–900 scale) with a personalised plan from Google Gemini.

**Stack:** FastAPI · SQLAlchemy (SQLite) · JWT auth · React 18 · Vite · Recharts · Gemini API

[![Demo Video](https://img.shields.io/badge/Demo_Video-Google_Drive-FF5722?style=for-the-badge&logo=googledrive&logoColor=white)](https://drive.google.com/drive/folders/1A_5hlWGVm2f2iPAaXJgmmhmWI282nzYn)
[![Project Documentation](https://img.shields.io/badge/Project_Document-Google_Drive-4285F4?style=for-the-badge&logo=googledocs&logoColor=white)](https://drive.google.com/drive/folders/1A_5hlWGVm2f2iPAaXJgmmhmWI282nzYn)

## Run it

### 1. Backend (needs Python 3.10+)
```bash
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                   # then add your GEMINI_API_KEY and a JWT_SECRET
uvicorn app.main:app --reload --port 8000
```
Get a free Gemini key at https://aistudio.google.com/apikey. API docs: http://localhost:8000/docs

### 2. Frontend (needs Node 18+)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Vite proxies `/api` to the backend.

## How the scenarios map to code

| Scenario | Where |
|---|---|
| 1. Onboarding, DTI calculated and saved | `PUT /api/financials` → `services.compute_dti`, `FinancialsForm.jsx` |
| 2. AI consultation, 5-step plan | `POST /api/advice` → `ai.py` (Gemini), `AdvicePanel.jsx` |
| 3. Progress line chart | `GET /api/dashboard` (`history`), `HistoryChart.jsx` |
| 4. Update after paying a loan, delta and pie refresh | `PUT /api/financials` returns `delta`; `UtilizationPie.jsx` |

## Notes
- Every update adds a **snapshot** row, so history is never overwritten.
- DTI and utilisation are computed on the server, not trusted from the client.
- If Gemini is unavailable or no key is set, the app returns a rule-based plan (`services.fallback_advice`) and labels it as such.
- Score bands: Poor 300–549, Fair 550–649, Good 650–749, Excellent 750–900.
- The credit score is entered by the user; the app does not pull from bureaus.
- For production: set a strong `JWT_SECRET`, use Postgres via `DATABASE_URL`, serve over HTTPS, and add rate limiting on auth and `/api/advice`.
