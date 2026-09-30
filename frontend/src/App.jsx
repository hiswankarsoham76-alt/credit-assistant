import { useCallback, useEffect, useState } from "react";
import { api, clearToken, getToken, setToken } from "./api.js";
import AuthPage from "./components/AuthPage.jsx";
import FinancialsForm from "./components/FinancialsForm.jsx";
import Dashboard from "./components/Dashboard.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(Boolean(getToken()));
  const [data, setData] = useState(null); // dashboard payload
  const [view, setView] = useState("dashboard"); // "dashboard" | "form"
  const [notice, setNotice] = useState(null);

  const signOut = useCallback(() => {
    clearToken();
    setUser(null);
    setData(null);
    setView("dashboard");
  }, []);

  const loadDashboard = useCallback(async () => {
    const d = await api.dashboard();
    setData(d);
    setView(d.has_data ? "dashboard" : "form");
    return d;
  }, []);

  useEffect(() => {
    window.addEventListener("ca:signed-out", signOut);
    return () => window.removeEventListener("ca:signed-out", signOut);
  }, [signOut]);

  useEffect(() => {
    if (!getToken()) return;
    api
      .me()
      .then((u) => {
        setUser(u);
        return loadDashboard();
      })
      .catch(signOut)
      .finally(() => setBooting(false));
  }, [loadDashboard, signOut]);

  async function handleAuth(res) {
    setToken(res.access_token);
    setUser(res.user);
    await loadDashboard();
  }

  async function handleSaved({ delta }) {
    await loadDashboard();
    setView("dashboard");
    if (delta === null) setNotice("Saved. Your credit history starts here.");
    else if (delta > 0) setNotice(`Saved. Your score is up ${delta} points since the last update.`);
    else if (delta < 0) setNotice(`Saved. Your score is down ${Math.abs(delta)} points since the last update.`);
    else setNotice("Saved. Your score is unchanged since the last update.");
  }

  if (booting) return <div className="boot">Loading…</div>;
  if (!user) return <AuthPage onAuth={handleAuth} />;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">Credit Assistant</div>
        <div className="topbar-right">
          <span className="who">{user.name}</span>
          {view === "dashboard" && data?.has_data && (
            <button className="btn ghost" onClick={() => { setNotice(null); setView("form"); }}>
              Update my details
            </button>
          )}
          <button className="btn ghost" onClick={signOut}>Sign out</button>
        </div>
      </header>

      <main className="main">
        {view === "form" ? (
          <FinancialsForm
            firstTime={!data?.has_data}
            initial={data?.latest}
            name={user.name}
            onSaved={handleSaved}
            onCancel={data?.has_data ? () => setView("dashboard") : null}
          />
        ) : (
          data && <Dashboard data={data} notice={notice} dismissNotice={() => setNotice(null)} />
        )}
      </main>
    </div>
  );
}
