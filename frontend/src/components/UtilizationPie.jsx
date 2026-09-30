import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { inr } from "../format.js";

export default function UtilizationPie({ breakdown, utilization }) {
  const total = breakdown.used + breakdown.available;
  if (total === 0) {
    return <div className="empty"><p>No credit card limit added yet.</p></div>;
  }
  const color = utilization > 50 ? "#b3372f" : utilization > 30 ? "#c9821a" : "#3f7d5a";
  const data = [
    { name: "Used", value: breakdown.used, fill: color },
    { name: "Available", value: breakdown.available, fill: "#dfe5e6" },
  ];
  return (
    <div className="pie">
      <div className="pie-wrap" role="img" aria-label={`${utilization}% of credit limit used`}>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={62} outerRadius={88} startAngle={90} endAngle={-270} stroke="none">
              {data.map((d) => <Cell key={d.name} fill={d.fill} />)}
            </Pie>
            <Tooltip formatter={(v) => inr(v)} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pie-center"><strong>{utilization.toFixed(0)}%</strong><span>used</span></div>
      </div>
      <ul className="legend">
        <li><i style={{ background: color }} />Used {inr(breakdown.used)}</li>
        <li><i style={{ background: "#dfe5e6" }} />Available {inr(breakdown.available)}</li>
      </ul>
    </div>
  );
}
