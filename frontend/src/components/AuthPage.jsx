import { useState } from "react";
import { api } from "../api.js";

export default function AuthPage({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res =
        mode === "login"
          ? await api.login({ email: form.email, password: form.password })
          : await api.register(form);
      await onAuth(res);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <section className="auth-intro">
        <h1>Know where your credit score stands, and what moves it.</h1>
        <p>
          Enter your CIBIL score and monthly numbers. Credit Assistant shows what is holding
          your score back and gives you a five-step plan to reach 750.
        </p>
        <div className="scale" aria-hidden="true">
          <span style={{ flex: 250, background: "var(--poor)" }}>300</span>
          <span style={{ flex: 100, background: "var(--fair)" }}>550</span>
          <span style={{ flex: 100, background: "var(--good)" }}>650</span>
          <span style={{ flex: 150, background: "var(--excellent)" }}>750 – 900</span>
        </div>
      </section>

      <form className="auth-card" onSubmit={submit}>
        <h2>{mode === "login" ? "Sign in" : "Create your account"}</h2>

        {mode === "register" && (
          <label>
            Full name
            <input required value={form.name} onChange={set("name")} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input type="email" required value={form.email} onChange={set("email")} autoComplete="email" />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            minLength={mode === "register" ? 8 : undefined}
            maxLength={72}
            value={form.password}
            onChange={set("password")}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
          {mode === "register" && <small>At least 8 characters.</small>}
        </label>

        {error && <p className="error" role="alert">{error}</p>}

        <button className="btn primary" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
        </button>

        <button
          type="button"
          className="link"
          onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
        >
          {mode === "login" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}
