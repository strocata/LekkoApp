import { MODES, useTimer } from "../timer/TimerContext.js";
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

// Mini timer: shows the real app-wide timer; click to open the Timer screen.
function NowMini({ onOpen }) {
  const timer = useTimer();
  const started = timer.running || timer.remaining < timer.total;
  const state = timer.running ? "Running" : started ? "Paused" : "Idle";
  const m = String(Math.floor(timer.remaining / 60)).padStart(2, "0");
  const s = String(timer.remaining % 60).padStart(2, "0");
  return (
    <button type="button" className="now-mini" onClick={onOpen} title="Open timer (T)">
      <div className="row spread" style={{ marginBottom: 8 }}>
        <span className="cap" style={{ color: timer.running ? "var(--accent)" : undefined }}>
          {timer.running ? "● " : "○ "}
          {MODES[timer.mode].label}
        </span>
        <span className="cap dim">{state}</span>
      </div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: 28, lineHeight: 1, color: "var(--fg-0)", letterSpacing: "0.04em" }}>
        {m}:{s}
      </div>
      <div className="dim" style={{ fontSize: 11, marginTop: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {timer.mode !== "focus" ? "Break" : timer.task ? timer.task.title : "No task"}
      </div>
    </button>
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
        <NowMini onOpen={() => setView("timer")} />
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
