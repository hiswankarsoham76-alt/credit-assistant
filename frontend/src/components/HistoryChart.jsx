import {
  CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { shortDate } from "../format.js";

export default function HistoryChart({ history }) {
  if (history.length < 2) {
    return (
      <div className="empty">
        <p>Your score history appears here after your second update.</p>
        <p className="muted">Come back after your next credit report and use “Update my details”.</p>
      </div>
    );
  }
  const rows = history.map((h) => ({ ...h, label: shortDate(h.created_at) }));
  return (
    <div className="chart" role="img" aria-label="Line chart of credit score over time">
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={rows} margin={{ top: 10, right: 16, bottom: 0, left: -8 }}>
          <ReferenceArea y1={750} y2={900} fill="#0d5c63" fillOpacity={0.08} />
          <CartesianGrid stroke="#dfe5e6" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis domain={[300, 900]} ticks={[300, 550, 650, 750, 900]} tick={{ fontSize: 12 }} />
          <Tooltip
            formatter={(v, k) => [k === "credit_score" ? v : `${v}%`, k === "credit_score" ? "Score" : k]}
            labelStyle={{ fontWeight: 600 }}
          />
          <Line type="monotone" dataKey="credit_score" stroke="#0d5c63" strokeWidth={3}
                dot={{ r: 4, fill: "#0d5c63" }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
      <p className="muted small">Shaded area marks the Excellent range (750 and above).</p>
    </div>
  );
}
