import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function AdvicePanel({ latestSnapshotId }) {
  const [advice, setAdvice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.latestAdvice().then(setAdvice).catch(() => {});
  }, [latestSnapshotId]);

  async function generate() {
    setLoading(true);
    setError("");
    try {
      setAdvice(await api.generateAdvice());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel advice">
      <div className="panel-head">
        <h2>Your plan to reach Excellent</h2>
        <button className="btn primary" onClick={generate} disabled={loading}>
          {loading ? "Analysing…" : advice ? "Refresh plan" : "Get my plan"}
        </button>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {!advice && !loading && (
        <p className="muted">
          Our AI advisor reads your numbers and writes five steps ordered by how much they can help your score.
        </p>
      )}

      {advice && (
        <>
          {advice.stale && (
            <p className="stale">You have updated your details since this plan was written. Refresh it to match.</p>
          )}
          <p className="summary">{advice.summary}</p>

          {advice.strengths?.length > 0 && (
            <ul className="strengths">
              {advice.strengths.map((s) => <li key={s}>{s}</li>)}
            </ul>
          )}

          <ol className="steps">
            {advice.plan.map((step, i) => (
              <li key={i}>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </li>
            ))}
          </ol>

          <p className="muted small">
            {advice.source === "gemini"
              ? "Written by Google Gemini from your numbers. General guidance, not financial advice."
              : "The AI advisor could not be reached, so this plan comes from built-in rules. Try refreshing in a moment."}
          </p>
        </>
      )}
    </section>
  );
}
