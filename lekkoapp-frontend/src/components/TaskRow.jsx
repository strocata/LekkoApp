import { useState } from "react";

// One line of a task list: checkbox, title, project/due, pomodoro dots.
export default function TaskRow({ title, project, pomos, due, last }) {
  const [done, setDone] = useState(false);
  return (
    <div className="row" style={{ padding: "14px 20px", borderBottom: last ? "none" : "1px dotted var(--line)", gap: 14 }}>
      <span className={`checkbox ${done ? "on" : ""}`} onClick={() => setDone(!done)}></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, color: done ? "var(--fg-3)" : "var(--fg-0)", textDecoration: done ? "line-through" : "none" }}>
          {title}
        </div>
        <div className="cap" style={{ marginTop: 2 }}>{project} · due {due}</div>
      </div>
      <div className="dotbar" title="pomodoros">
        {pomos.map((p, i) => (
          <i key={i} className={p ? "on" : ""} />
        ))}
      </div>
    </div>
  );
}
