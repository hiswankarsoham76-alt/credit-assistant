import { BAND_COLORS } from "../format.js";

// Semicircle gauge mapped to the 300-900 scale, with band boundaries marked.
const MIN = 300, MAX = 900, CX = 150, CY = 150, R = 120;

const pt = (score, r = R) => {
  const t = (score - MIN) / (MAX - MIN);
  const a = Math.PI * (1 - t);
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
};

const arc = (from, to) => {
  const [x1, y1] = pt(from);
  const [x2, y2] = pt(to);
  return `M ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2}`;
};

const SEGMENTS = [
  [300, 550, "Poor"],
  [550, 650, "Fair"],
  [650, 750, "Good"],
  [750, 900, "Excellent"],
];

export default function ScoreGauge({ score, band }) {
  const [nx, ny] = pt(score, R - 22);
  return (
    <svg viewBox="0 0 300 175" className="gauge" role="img" aria-label={`Credit score ${score}, ${band}`}>
      {SEGMENTS.map(([a, b, name]) => (
        <path key={name} d={arc(a, b)} stroke={BAND_COLORS[name]} strokeWidth="14" fill="none"
              opacity={name === band ? 1 : 0.28} />
      ))}
      {[550, 650, 750].map((v) => {
        const [x, y] = pt(v, R + 16);
        return <text key={v} x={x} y={y} className="tick" textAnchor="middle">{v}</text>;
      })}
      <line x1={CX} y1={CY} x2={nx} y2={ny} stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      <circle cx={CX} cy={CY} r="6" fill="var(--ink)" />
      <text x={CX} y={CY + 24} textAnchor="middle" className="gauge-score">{score}</text>
    </svg>
  );
}
