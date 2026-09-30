"""Credit maths and rule-based analysis, tuned for the Indian market (CIBIL 300-900)."""

from .models import Snapshot

BANDS = [
    (750, 900, "Excellent"),
    (650, 749, "Good"),
    (550, 649, "Fair"),
    (300, 549, "Poor"),
]
EXCELLENT_THRESHOLD = 750


def score_band(score: int) -> str:
    for low, high, name in BANDS:
        if low <= score <= high:
            return name
    return "Poor"


def compute_dti(monthly_emi: float, monthly_income: float) -> float:
    """Debt-to-income: monthly loan/EMI outgo as a percent of monthly income."""
    return round(monthly_emi / monthly_income * 100, 1) if monthly_income > 0 else 0.0


def compute_utilization(credit_used: float, credit_limit: float) -> float:
    return round(credit_used / credit_limit * 100, 1) if credit_limit > 0 else 0.0


def snapshot_to_dict(s: Snapshot) -> dict:
    return {
        "id": s.id,
        "credit_score": s.credit_score,
        "band": score_band(s.credit_score),
        "monthly_income": s.monthly_income,
        "monthly_expenses": s.monthly_expenses,
        "monthly_emi": s.monthly_emi,
        "credit_limit": s.credit_limit,
        "credit_used": s.credit_used,
        "missed_payments": s.missed_payments,
        "dti_ratio": s.dti_ratio,
        "utilization": s.utilization,
        "savings_rate": savings_rate(s),
        "created_at": s.created_at.isoformat() if s.created_at else None,
    }


def savings_rate(s: Snapshot) -> float:
    if s.monthly_income <= 0:
        return 0.0
    left = s.monthly_income - s.monthly_expenses - s.monthly_emi
    return round(left / s.monthly_income * 100, 1)


def find_bottlenecks(s: Snapshot) -> list[dict]:
    """Return the issues holding the score back, most severe first."""
    issues = []

    if s.missed_payments > 0:
        issues.append({
            "key": "missed_payments",
            "severity": "critical",
            "title": f"{s.missed_payments} missed payment{'s' if s.missed_payments > 1 else ''} in the last 12 months",
            "detail": "Payment history is the biggest factor in your score. Every on-time payment from now on helps repair it.",
        })

    if s.utilization > 50:
        issues.append({
            "key": "utilization",
            "severity": "critical",
            "title": f"Credit utilisation is {s.utilization:.0f}%",
            "detail": "Above 50% weighs heavily on your score. Aim to stay under 30% of your total limit.",
        })
    elif s.utilization > 30:
        issues.append({
            "key": "utilization",
            "severity": "warning",
            "title": f"Credit utilisation is {s.utilization:.0f}%",
            "detail": "Lenders like to see usage under 30% of your limit.",
        })

    if s.dti_ratio > 50:
        issues.append({
            "key": "dti",
            "severity": "critical",
            "title": f"EMIs take {s.dti_ratio:.0f}% of your income",
            "detail": "Most Indian lenders get cautious when EMIs pass 50% of income (FOIR).",
        })
    elif s.dti_ratio > 40:
        issues.append({
            "key": "dti",
            "severity": "warning",
            "title": f"EMIs take {s.dti_ratio:.0f}% of your income",
            "detail": "This leaves little room for a new loan. Below 40% is a comfortable range.",
        })

    if savings_rate(s) < 10:
        issues.append({
            "key": "savings",
            "severity": "warning",
            "title": "Less than 10% of income left after expenses and EMIs",
            "detail": "A thin buffer makes missed payments more likely when something unexpected comes up.",
        })

    order = {"critical": 0, "warning": 1}
    return sorted(issues, key=lambda i: order[i["severity"]])


def fallback_advice(s: Snapshot) -> dict:
    """Rule-based plan used when Gemini is unavailable."""
    band = score_band(s.credit_score)
    steps = []

    if s.missed_payments > 0:
        steps.append({
            "title": "Bring every account up to date",
            "detail": "Clear any overdue amount today and set up auto-debit (NACH/e-mandate) for at least the minimum due on every card and loan.",
        })
    else:
        steps.append({
            "title": "Automate every payment",
            "detail": "Set up auto-debit for at least the minimum due on each card and EMI so nothing slips, even in a busy month.",
        })

    if s.utilization > 30:
        target = s.credit_limit * 0.30
        steps.append({
            "title": "Bring card usage under 30% of your limit",
            "detail": f"You use ₹{s.credit_used:,.0f} of ₹{s.credit_limit:,.0f}. Getting below ₹{target:,.0f} will help. Paying part of the bill before the statement date lowers the balance that gets reported.",
        })
    else:
        steps.append({
            "title": "Keep usage where it is",
            "detail": "Your utilisation is healthy. Keep it below 30% and avoid closing your oldest card, since account age counts in your favour.",
        })

    if s.dti_ratio > 40:
        steps.append({
            "title": "Reduce EMI load",
            "detail": "Prepay the loan with the highest interest rate first, or ask your bank about a balance transfer at a lower rate. Avoid taking new loans until EMIs fall under 40% of income.",
        })
    else:
        steps.append({
            "title": "Avoid new loan applications for now",
            "detail": "Each application triggers a hard enquiry on your report. Space applications at least six months apart.",
        })

    steps.append({
        "title": "Check your credit report for errors",
        "detail": "You can get one free report a year from each bureau (CIBIL, Experian, Equifax, CRIF High Mark). Dispute wrong entries through the bureau's portal.",
    })

    steps.append({
        "title": "Build a three-month cushion",
        "detail": "Keep at least three months of expenses and EMIs in a savings account or liquid fund so an emergency never causes a missed payment.",
    })

    to_go = max(EXCELLENT_THRESHOLD - s.credit_score, 0)
    summary = (
        f"Your score of {s.credit_score} is in the {band} range."
        + (f" You are {to_go} points from Excellent (750+)." if to_go else " You are already in the Excellent range; the goal is to keep it there.")
    )
    return {
        "summary": summary,
        "strengths": [],
        "plan": steps[:5],
    }
