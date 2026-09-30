export const inr = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n ?? 0);

export const shortDate = (iso) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" });

export const BAND_COLORS = {
  Poor: "#b3372f",
  Fair: "#c9821a",
  Good: "#3f7d5a",
  Excellent: "#0d5c63",
};
