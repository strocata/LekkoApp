import { useState } from "react";
import { auth } from "../api.js";
import Brandmark from "../components/Brandmark.jsx";

// Turn API error codes into something a human can read.
function describe(err) {
  switch (err.status) {
    case 401: return "Wrong email or password.";
    case 403: return "Confirm your email before signing in.";
    case 423: return "Too many attempts. Account locked for 15 minutes.";
    default:  return err.status ? `Server error (${err.status}). Try again.` : "Can't reach the server. Is the API running?";
  }
}

export default function Login({ onLogin }) {
  // Each input is "controlled": its value lives in state, onChange updates it.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    setBusy(true);
    setError("");
    try {
      const user = await auth.login(email, password, remember);
      onLogin(user); // tell App we're in; App switches to the main screen
    } catch (err) {
      setError(describe(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap dots-bg">
      <form className="panel login-card" onSubmit={handleSubmit}>
        <div className="panel-b" style={{ padding: 32 }}>
          <div style={{ color: "var(--fg-0)" }}>
            <Brandmark size={5} />
          </div>
          <div className="cap" style={{ marginTop: 12 }}>Productivity console · sign in</div>

          <div className="col" style={{ gap: 16, marginTop: 32 }}>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                className="input"
                type="email"
                autoComplete="username"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                className="input"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="row" style={{ gap: 10, cursor: "pointer", userSelect: "none" }} onClick={() => setRemember(!remember)}>
              <span className={`checkbox ${remember ? "on" : ""}`} />
              <span className="cap">Remember me · 14 days</span>
            </div>

            {error && (
              <div className="status bad" role="alert" style={{ justifyContent: "flex-start", padding: "8px 10px" }}>
                <span className="dot"></span>
                {error}
              </div>
            )}

            <button className="btn primary" type="submit" disabled={busy} style={{ padding: "12px", marginTop: 8, justifyContent: "center" }}>
              {busy ? "Signing in…" : "▶ Sign in"}
            </button>
          </div>
        </div>
        <div className="login-foot cap dim">
          No account yet? Register in the MVC app for now.
        </div>
      </form>
    </div>
  );
}
