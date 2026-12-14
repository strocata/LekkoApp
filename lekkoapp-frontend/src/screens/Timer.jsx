import { useEffect, useState } from "react";
import DotDigit from "../components/DotDigit.jsx";

// Local-only timer for now; wired to /api/timerlog in a later step.
const MODES = {
  focus: { label: "Focus", mins: 25 },
  short: { label: "Short break", mins: 5 },
  long: { label: "Long break", mins: 15 },
};

export default function Timer() {
  const [mode, setMode] = useState("focus");
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(MODES.focus.mins * 60);
  const [completed, setCompleted] = useState(1);

  // Derived value: no need to store it, just compute it on every render.
  const total = MODES[mode].mins * 60;

  // Switching mode resets the clock. Done in the click handler, not in an effect.
  function switchMode(next) {
    setMode(next);
    setRemaining(MODES[next].mins * 60);
    setRunning(false);
  }

  // While running, tick once a second. The cleanup stops the interval on pause.
  useEffect(() => {
    if (!running) return;
    const i = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(i);
  }, [running]);

  // Stop automatically when the clock reaches zero.
  if (running && remaining === 0) setRunning(false);

  const m = String(Math.floor(remaining / 60)).padStart(2, "0");
  const s = String(remaining % 60).padStart(2, "0");
  const pct = 1 - remaining / total;
  const elapsed = total - remaining;

  return (
    <section className="page" style={{ paddingTop: 32 }}>
      <div className="row spread" style={{ marginBottom: 24 }}>
        <div>
          <span className="cap">Focus / Pomodoro Timer</span>
          <h1 style={{ marginTop: 6 }}>Pomodoro</h1>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className="status run"><span className="dot"></span>{running ? "Running" : "Idle"}</span>
          <span className="cap dim">Session 02 / 04</span>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        {/* Mode tabs */}
        <div className="row" style={{
          padding: "12px 20px",
          borderBottom: "1px dashed var(--line)",
          gap: 4,
        }}>
          {Object.entries(MODES).map(([k, v]) => (
            <button key={k} onClick={() => switchMode(k)} style={{
              padding: "8px 14px",
              background: mode === k ? "var(--bg-2)" : "transparent",
              border: mode === k ? "1px solid var(--line)" : "1px solid transparent",
              color: mode === k ? "var(--fg-0)" : "var(--fg-2)",
              borderRadius: 4,
              fontSize: 11,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              fontFamily: "inherit",
            }}>
              {mode === k && "● "}{v.label} · {String(v.mins).padStart(2, "0")}m
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <span className="cap dim">{Math.round(pct * 100)}% elapsed</span>
        </div>

        {/* LCD display */}
        <div style={{
          padding: "64px 20px 48px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          background: "var(--bg-0)",
          backgroundImage: "radial-gradient(circle, var(--line-soft) 1px, transparent 1px)",
          backgroundSize: "10px 10px",
          position: "relative",
        }}>
          <div className="cap" style={{ marginBottom: 24, color: "var(--fg-2)" }}>
            ▮▮▮▮ Currently focusing on
          </div>
          <div style={{ fontSize: 16, color: "var(--fg-0)", marginBottom: 40 }}>
            Homework <span className="dim" style={{ marginLeft: 8 }}>· Pomodoro App</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <DotDigit char={m[0]} dot={14} gap={4} color="var(--fg-0)" off="var(--bg-2)" />
            <DotDigit char={m[1]} dot={14} gap={4} color="var(--fg-0)" off="var(--bg-2)" />
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <span style={{ width: 12, height: 12, borderRadius: "50%", background: running ? "var(--fg-0)" : "var(--bg-2)" }} />
              <span style={{ width: 12, height: 12, borderRadius: "50%", background: running ? "var(--fg-0)" : "var(--bg-2)" }} />
            </div>
            <DotDigit char={s[0]} dot={14} gap={4} color="var(--fg-0)" off="var(--bg-2)" />
            <DotDigit char={s[1]} dot={14} gap={4} color="var(--fg-0)" off="var(--bg-2)" />
          </div>

          {/* Progress strip */}
          <div style={{
            marginTop: 48,
            width: "100%",
            maxWidth: 520,
            display: "flex",
            gap: 3,
          }}>
            {Array.from({ length: 50 }).map((_, i) => {
              const on = i / 50 < pct;
              return <div key={i} style={{ flex: 1, height: 8, background: on ? "var(--fg-0)" : "var(--bg-2)", borderRadius: 1 }} />;
            })}
          </div>

          <div className="cap" style={{ marginTop: 16, color: "var(--fg-2)" }}>
            {String(Math.floor(elapsed / 60)).padStart(2, "0")}:{String(elapsed % 60).padStart(2, "0")} elapsed · {m}:{s} remaining
          </div>
        </div>

        {/* Controls */}
        <div style={{
          padding: "20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          borderTop: "1px dashed var(--line)",
        }}>
          <button className="btn primary" onClick={() => setRunning(!running)} style={{ padding: "12px 28px", fontSize: 13 }}>
            {running ? "■ Pause" : "▶ Start"}
          </button>
          <button className="btn" onClick={() => { setRemaining(total); setRunning(false); }}>↺ Reset</button>
          <button className="btn ghost" onClick={() => { setRunning(false); setRemaining(0); setCompleted(c => c + 1); }}>↦ Skip</button>
          <div style={{ flex: 1 }} />
          <span className="cap">Sound · ON</span>
          <span className="cap">Auto-start · OFF</span>
        </div>
      </div>

      {/* Current task card + session log */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
        <div className="panel">
          <div className="panel-h">
            <span className="t">Current task</span>
            <div className="right"><button className="btn sm ghost">Edit task →</button></div>
          </div>
          <div className="panel-b">
            <div style={{ fontSize: 18, color: "var(--fg-0)", marginBottom: 4 }}>Homework</div>
            <div className="muted" style={{ fontSize: 12, marginBottom: 16 }}>Lorem ipsum — finish the calc problem set, focus on integration by parts.</div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24, padding: "16px 0", borderTop: "1px dotted var(--line)", borderBottom: "1px dotted var(--line)" }}>
              <div>
                <div className="cap">Estimated</div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 36, lineHeight: 1, marginTop: 6 }}>04</div>
              </div>
              <div>
                <div className="cap">Completed</div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 36, lineHeight: 1, marginTop: 6 }}>{String(completed).padStart(2, "0")}</div>
              </div>
              <div>
                <div className="cap">Due</div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 36, lineHeight: 1, marginTop: 6 }}>2/14</div>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <div className="row spread" style={{ marginBottom: 6 }}>
                <span className="cap">Progress</span>
                <span className="cap">{completed} / 4 ({Math.round(completed/4*100)}%)</span>
              </div>
              <div className="dotbar">
                {Array.from({ length: 4 }).map((_, i) => <i key={i} className={i < completed ? "on" : ""} style={{ width: 16, height: 16 }} />)}
              </div>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-h"><span className="t">Today's log</span></div>
          <div className="panel-b" style={{ padding: 0 }}>
            {[
              { t: "09:14", d: "Focus 25m", task: "Homework", k: "ok" },
              { t: "09:39", d: "Short break 5m", task: "—", k: "" },
              { t: "09:44", d: "Focus 25m", task: "Homework", k: "ok" },
              { t: "10:09", d: "Short break 5m", task: "—", k: "" },
              { t: "10:14", d: "Focus 25m", task: "Refactor", k: "ok" },
              { t: "10:39", d: "Now · in progress", task: "Homework", k: "run" },
            ].map((row, i, arr) => (
              <div key={i} className="row" style={{
                padding: "10px 20px",
                borderBottom: i < arr.length - 1 ? "1px dotted var(--line)" : "none",
                gap: 12,
              }}>
                <span className="num" style={{ width: 44, color: "var(--fg-2)" }}>{row.t}</span>
                <span style={{ flex: 1, fontSize: 12 }}>{row.d}</span>
                <span className="cap">{row.task}</span>
                <span className={`status ${row.k}`} style={{ padding: "2px 6px" }}><span className="dot"></span></span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

