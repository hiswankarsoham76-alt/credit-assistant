import { useMemo, useState } from "react";
import { api } from "../api.js";
import { inr } from "../format.js";

const FIELDS = [
  { key: "credit_score", label: "Credit score", hint: "Your latest CIBIL or other bureau score, from 300 to 900.", min: 300, max: 900 },
  { key: "monthly_income", label: "Monthly income (₹)", hint: "Take-home income, after tax.", min: 1 },
  { key: "monthly_expenses", label: "Monthly expenses (₹)", hint: "Rent, food, bills and other living costs. Leave out EMIs.", min: 0 },
  { key: "monthly_emi", label: "Total monthly EMIs (₹)", hint: "Home, car, personal and other loan instalments.", min: 0 },
  { key: "credit_limit", label: "Total credit card limit (₹)", hint: "Add up the limits on all your cards.", min: 0 },
  { key: "credit_used", label: "Credit card balance used (₹)", hint: "What you currently owe across those cards.", min: 0 },
  { key: "missed_payments", label: "Missed payments, last 12 months", hint: "Count of EMIs or card bills paid late or missed.", min: 0, max: 60 },
];

export default function FinancialsForm({ firstTime, initial, name, onSaved, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map((f) => [f.key, initial ? String(initial[f.key]) : ""]))
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const live = useMemo(() => {
    const n = (k) => Number(values[k]) || 0;
    return {
      dti: n("monthly_income") > 0 ? (n("monthly_emi") / n("monthly_income")) * 100 : null,
      util: n("credit_limit") > 0 ? (n("credit_used") / n("credit_limit")) * 100 : null,
    };
  }, [values]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const payload = Object.fromEntries(FIELDS.map((f) => [f.key, Number(values[f.key] || 0)]));
      const res = await api.saveFinancials(payload);
      await onSaved(res);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="panel form" onSubmit={submit}>
      <h1>{firstTime ? `Welcome, ${name.split(" ")[0]}. Let's set your baseline.` : "Update your details"}</h1>
      <p className="lede">
        {firstTime
          ? "These numbers let us work out your debt-to-income ratio and card utilisation."
          : "Each update is added to your history, so the chart shows how your score moves over time."}
      </p>

      <div className="grid">
        {FIELDS.map((f) => (
          <label key={f.key}>
            {f.label}
            <input
              type="number"
              inputMode="numeric"
              required
              min={f.min}
              max={f.max}
              step="1"
              value={values[f.key]}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
            />
            <small>{f.hint}</small>
          </label>
        ))}
      </div>

      <div className="live" aria-live="polite">
        <div>
          <span className="live-label">Debt-to-income</span>
          <strong>{live.dti === null ? "–" : `${live.dti.toFixed(1)}%`}</strong>
        </div>
        <div>
          <span className="live-label">Card utilisation</span>
          <strong>{live.util === null ? "–" : `${live.util.toFixed(1)}%`}</strong>
        </div>
        <div>
          <span className="live-label">Left each month</span>
          <strong>
            {values.monthly_income
              ? inr(Number(values.monthly_income) - Number(values.monthly_expenses || 0) - Number(values.monthly_emi || 0))
              : "–"}
          </strong>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="actions">
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save details"}</button>
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
