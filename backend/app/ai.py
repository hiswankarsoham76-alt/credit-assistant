"""Gemini integration. Uses the REST API directly so there's no SDK version to pin."""

import json
import os

import httpx

from .models import Snapshot
from .services import EXCELLENT_THRESHOLD, savings_rate, score_band

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


class AIUnavailable(Exception):
    pass


def build_prompt(name: str, s: Snapshot) -> str:
    return f"""You are a credit advisor for people in India. Give practical advice based on how Indian
banks and credit bureaus (CIBIL, Experian, Equifax, CRIF High Mark) actually work. Use rupees (₹) and the
Indian numbering style. The scoring scale is 300-900; 750+ is treated as Excellent.

User: {name}
Credit score: {s.credit_score} ({score_band(s.credit_score)}); points to Excellent: {max(EXCELLENT_THRESHOLD - s.credit_score, 0)}
Monthly income: ₹{s.monthly_income:,.0f}
Monthly expenses: ₹{s.monthly_expenses:,.0f}
Monthly EMIs: ₹{s.monthly_emi:,.0f}
Debt-to-income ratio: {s.dti_ratio}%
Total credit limit: ₹{s.credit_limit:,.0f}
Credit used: ₹{s.credit_used:,.0f}
Credit utilisation: {s.utilization}%
Missed payments (last 12 months): {s.missed_payments}
Share of income left after expenses and EMIs: {savings_rate(s)}%

Reply with JSON only, in exactly this shape:
{{
  "summary": "2-3 sentences on their credit health in plain language",
  "strengths": ["up to 3 short things they are doing well; empty list if none"],
  "plan": [
    {{"title": "short action, under 8 words", "detail": "1-2 sentences with specific numbers in ₹ where useful"}}
  ]
}}

Rules:
- "plan" must have exactly 5 steps, ordered by impact on the score.
- Be specific to their numbers. Do not give generic tips that ignore the data.
- Do not recommend specific loan or card products by brand name.
- Do not promise a score outcome or a timeline you cannot guarantee.
"""


def _validate(data: dict) -> dict:
    plan = data.get("plan")
    if not isinstance(data.get("summary"), str) or not isinstance(plan, list) or not plan:
        raise AIUnavailable("Unexpected response shape from Gemini")
    clean_plan = []
    for step in plan[:5]:
        if isinstance(step, dict) and step.get("title") and step.get("detail"):
            clean_plan.append({"title": str(step["title"]), "detail": str(step["detail"])})
    if not clean_plan:
        raise AIUnavailable("Gemini returned an empty plan")
    strengths = [str(x) for x in data.get("strengths", []) if isinstance(x, str)][:3]
    return {"summary": data["summary"], "strengths": strengths, "plan": clean_plan}


async def ask_gemini(name: str, s: Snapshot) -> dict:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise AIUnavailable("GEMINI_API_KEY is not set")

    body = {
        "contents": [{"parts": [{"text": build_prompt(name, s)}]}],
        "generationConfig": {"temperature": 0.4, "responseMimeType": "application/json"},
    }
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                GEMINI_URL.format(model=GEMINI_MODEL),
                headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
                json=body,
            )
        resp.raise_for_status()
        text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
        return _validate(json.loads(text))
    except (httpx.HTTPError, KeyError, IndexError, json.JSONDecodeError) as exc:
        raise AIUnavailable(str(exc)) from exc
