import { useEffect, useState } from "react";
import Brandmark from "./Brandmark.jsx";
import NavGlyph from "./NavGlyph.jsx";

const WORKSPACE = [
  { id: "dashboard", label: "Dashboard", k: "1" },
  { id: "tasks", label: "Tasks", k: "2" },
  { id: "projects", label: "Projects", k: "3" },
  { id: "tags", label: "Tags", k: "4" },
];
const FOCUS = [
  { id: "timer", label: "Pomodoro", k: "T" },
  { id: "calendar", label: "Calendar", k: "C", soon: true },
];

function NavList({ items, view, setView }) {
  return (
    <ul className="sb-nav">
      {items.map((i) => (
        <li key={i.id}>
          <a
            className="sb-link"
            aria-current={view === i.id ? "page" : undefined}
            onClick={() => !i.soon && setView(i.id)}
            style={i.soon ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
          >
            <NavGlyph id={i.id} />
            <span>{i.label}</span>
            <span className="kbd">{i.soon ? "SOON" : i.k}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

// Mini pomodoro indicator. Mock data for now; wired to the real timer later.
function NowMini() {
  const [t, setT] = useState(15 * 60 + 22);
  useEffect(() => {
    const i = setInterval(() => setT((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(i);
  }, []);
  const m = String(Math.floor(t / 60)).padStart(2, "0");
  const s = String(t % 60).padStart(2, "0");
  return (
    <div style={{ border: "1px solid var(--line)", borderRadius: 6, padding: "10px 12px", background: "var(--bg-2)", marginTop: 4 }}>
      <div className="row spread" style={{ marginBottom: 8 }}>
        <span className="cap" style={{ color: "var(--accent)" }}>● Focus</span>
        <span className="cap dim">14:48</span>
      </div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 28, lineHeight: 1, color: "var(--fg-0)", letterSpacing: "0.04em" }}>
        {m}:{s}
      </div>
      <div className="dim" style={{ fontSize: 11, marginTop: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        Homework
      </div>
    </div>
  );
}

export default function Sidebar({ view, setView, user, onLogout }) {
  const initials = user.email.slice(0, 2).toUpperCase();
  return (
    <aside className="sidebar">
      <div className="sb-brand">
        <div onClick={() => setView("dashboard")} style={{ color: "var(--fg-0)" }}>
          <Brandmark size={3} />
        </div>
        <div className="cap" style={{ marginTop: 10, color: "var(--fg-3)" }}>v2 · build 2026.04</div>
      </div>

      <div className="sb-section">
        <div className="sb-label">Workspace</div>
        <NavList items={WORKSPACE} view={view} setView={setView} />
      </div>

      <div className="sb-section">
        <div className="sb-label">Focus</div>
        <NavList items={FOCUS} view={view} setView={setView} />
      </div>

      <div className="sb-section" style={{ marginTop: "auto" }}>
        <div className="sb-label">Now</div>
        <NowMini />
      </div>

      <div className="sb-foot">
        <div className="avatar">{initials}</div>
        <div className="who">
          <span className="e">Account</span>
          <span className="n" title={user.email}>{user.email}</span>
        </div>
        <button className="iconbtn logout" title="Sign out" onClick={onLogout}>⏻</button>
      </div>
    </aside>
  );
}
