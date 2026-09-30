import { BAND_COLORS, inr } from "../format.js";
import ScoreGauge from "./ScoreGauge.jsx";
import HistoryChart from "./HistoryChart.jsx";
import UtilizationPie from "./UtilizationPie.jsx";
import AdvicePanel from "./AdvicePanel.jsx";

function Delta({ delta }) {
  if (delta === null || delta === undefined) return null;
  if (delta === 0) return <span className="delta flat">No change since last update</span>;
  const up = delta > 0;
  return (
    <span className={`delta ${up ? "up" : "down"}`}>
      {up ? "▲" : "▼"} {Math.abs(delta)} points since last update
    </span>
  );
}

export default function Dashboard({ data, notice, dismissNotice }) {
  const { latest, delta, history, bottlenecks, utilization_breakdown, points_to_excellent } = data;
  const first = data.user.name.split(" ")[0];

  return (
    <div className="dash">
      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button className="link" onClick={dismissNotice}>Dismiss</button>
        </div>
      )}

      <section className="panel hero">
        <div>
          <h1>Hi {first}, your score is in the <span style={{ color: BAND_COLORS[latest.band] }}>{latest.band}</span> range.</h1>
          <Delta delta={delta} />
          <p className="lede">
            {points_to_excellent > 0
              ? `You are ${points_to_excellent} points away from Excellent (750+).`
              : "You are in the Excellent range. Keep your habits steady to stay there."}
          </p>
          <dl className="metrics">
            <div><dt>Debt-to-income</dt><dd>{latest.dti_ratio}%</dd></div>
            <div><dt>Card utilisation</dt><dd>{latest.utilization}%</dd></div>
            <div><dt>Left each month</dt><dd>{inr(latest.monthly_income - latest.monthly_expenses - latest.monthly_emi)}</dd></div>
            <div><dt>Missed payments</dt><dd>{latest.missed_payments}</dd></div>
          </dl>
        </div>
        <ScoreGauge score={latest.credit_score} band={latest.band} />
      </section>

      <div className="two">
        <section className="panel">
          <h2>Score over time</h2>
          <HistoryChart history={history} />
        </section>
        <section className="panel">
          <h2>Credit card usage</h2>
          <UtilizationPie breakdown={utilization_breakdown} utilization={latest.utilization} />
        </section>
      </div>

      <section className="panel">
        <h2>What is holding your score back</h2>
        {bottlenecks.length === 0 ? (
          <p className="muted">Nothing stands out. Your payments, utilisation and EMI load are all in healthy ranges.</p>
        ) : (
          <ul className="issues">
            {bottlenecks.map((b) => (
              <li key={b.key} className={b.severity}>
                <h3>{b.title}</h3>
                <p>{b.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AdvicePanel latestSnapshotId={latest.id} />
    </div>
  );
}
