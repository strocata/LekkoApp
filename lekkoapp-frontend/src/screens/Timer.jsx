import { useEffect, useState } from "react";
import { projects as projectsApi, tasks as tasksApi, timerLog } from "../api.js";
import DotDigit from "../components/DotDigit.jsx";
import Select from "../components/Select.jsx";
import { LONG_BREAK_EVERY, MODES, useTimer } from "../timer/TimerContext.js";
import { describeDue, pad2, parseUtc } from "../taskUtils.js";

const fmt = (sec) => `${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)}`;
const midnight = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

export default function Timer() {
  const timer = useTimer(); // shared timer state from <TimerProvider>
  const [taskList, setTaskList] = useState([]);
  const [projectList, setProjectList] = useState([]);
  const [log, setLog] = useState([]);

  // Reload tasks + today's log on open and after every session change (timer.version).
  useEffect(() => {
    let cancelled = false; // ignore late answers if the screen was closed meanwhile
    Promise.all([tasksApi.list(), projectsApi.list(), timerLog.since(midnight())])
      .then(([t, p, l]) => {
        if (cancelled) return;
        setTaskList(t);
        setProjectList(p);
        setLog(l);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [timer.version]);

  // Space = start / pause (when not typing in a field).
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== "Space" || ["INPUT", "TEXTAREA", "BUTTON"].includes(e.target.tagName)) return;
      e.preventDefault();
      if (timer.running) timer.pause();
      else if (!timer.busy) timer.start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [timer]);

  const isFocus = timer.mode === "focus";
  const pct = 1 - timer.remaining / timer.total;
  const elapsed = timer.total - timer.remaining;
  const mm = pad2(Math.floor(timer.remaining / 60));
  const ss = pad2(timer.remaining % 60);
  const started = timer.running || timer.remaining < timer.total;

  // Fresh copy of the selected task (pomodoro counts change after each session).
  const task = timer.task && (taskList.find((t) => t.id === timer.task.id) ?? timer.task);
  const projectName = (id) => projectList.find((p) => p.id === id)?.name;

  const openTasks = taskList.filter((t) => t.status !== "Completed" && t.status !== "Cancelled");
  const taskOptions = [
    { value: "", label: "— no task (not logged) —" },
    ...openTasks.map((t) => ({ value: t.id, label: `#${pad2(t.taskNumber)} ${t.title}` })),
  ];

  const statusLabel = timer.running ? "Running" : started ? "Paused" : "Idle";
  const cycle = (timer.focusCount % LONG_BREAK_EVERY) + 1;

  return (
    <section className="page" style={{ paddingTop: 32 }}>
      <div className="row spread" style={{ marginBottom: 24 }}>
        <div>
          <span className="cap">Focus / Pomodoro Timer</span>
          <h1 style={{ marginTop: 6 }}>Pomodoro</h1>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className={`status ${timer.running ? "run" : started ? "warn" : ""}`}>
            <span className="dot"></span>
            {statusLabel}
          </span>
          <span className="cap dim">Session {pad2(cycle)} / {pad2(LONG_BREAK_EVERY)}</span>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        {/* Mode tabs */}
        <div className="row" style={{ padding: "12px 20px", borderBottom: "1px dashed var(--line)", gap: 4, flexWrap: "wrap" }}>
          {Object.entries(MODES).map(([k, v]) => (
            <button key={k} className={`mode-tab ${timer.mode === k ? "on" : ""}`} onClick={() => timer.switchMode(k)}>
              {timer.mode === k && "● "}
              {v.label} · {pad2(v.mins)}m
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <span className="cap dim">{Math.round(pct * 100)}% elapsed</span>
        </div>

        {/* LCD display */}
        <div className="lcd">
          <div className="cap" style={{ marginBottom: 16, color: "var(--fg-2)" }}>
            {isFocus ? "▮▮▮▮ Currently focusing on" : "▯▯▯▯ Break time"}
          </div>
          <div style={{ fontSize: 16, color: "var(--fg-0)", marginBottom: 36, textAlign: "center" }}>
            {!isFocus ? (
              <span className="serif">Step away from the screen for a bit.</span>
            ) : task ? (
              <>
                {task.title}
                {projectName(task.projectId) && <span className="dim" style={{ marginLeft: 8 }}>· {projectName(task.projectId)}</span>}
              </>
            ) : (
              <span className="dim">No task picked — this pomodoro won't be logged</span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <DotDigit char={mm[0]} dot={14} gap={4} />
            <DotDigit char={mm[1]} dot={14} gap={4} />
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <span className={`colon ${timer.running ? "on" : ""}`} />
              <span className={`colon ${timer.running ? "on" : ""}`} />
            </div>
            <DotDigit char={ss[0]} dot={14} gap={4} />
            <DotDigit char={ss[1]} dot={14} gap={4} />
          </div>

          <div style={{ marginTop: 40, width: "100%", maxWidth: 520, display: "flex", gap: 3 }}>
            {Array.from({ length: 50 }).map((_, i) => (
              <div key={i} style={{ flex: 1, height: 8, borderRadius: 1, background: i / 50 < pct ? "var(--fg-0)" : "var(--bg-2)" }} />
            ))}
          </div>
          <div className="cap" style={{ marginTop: 16, color: "var(--fg-2)" }}>
            {fmt(elapsed)} elapsed · {mm}:{ss} remaining
          </div>
        </div>

        {/* Controls */}
        <div className="row" style={{ padding: 20, gap: 12, borderTop: "1px dashed var(--line)", flexWrap: "wrap" }}>
          <button
            className="btn primary"
            disabled={timer.busy}
            onClick={timer.running ? timer.pause : timer.start}
            style={{ padding: "12px 28px", fontSize: 13 }}
            title="Space"
          >
            {timer.running ? "■ Pause" : started ? "▶ Resume" : "▶ Start"}
          </button>
          <button className="btn" onClick={timer.reset} disabled={!started}>↺ Reset</button>
          <button className="btn ghost" onClick={timer.skip}>↦ Skip</button>
          <div style={{ flex: 1 }} />
          <div style={{ width: 300 }} title={timer.sessionId ? "Reset or finish the current pomodoro to switch tasks" : undefined}>
            <Select
              id="timer-task"
              value={timer.task?.id ?? ""}
              options={taskOptions}
              disabled={Boolean(timer.sessionId)}
              onChange={(id) => timer.selectTask(taskList.find((t) => t.id === id) ?? null)}
            />
          </div>
        </div>
        {timer.error && (
          <div className="status bad" role="alert" style={{ margin: "0 20px 20px", justifyContent: "flex-start", padding: "8px 10px" }}>
            <span className="dot"></span>
            {timer.error}
          </div>
        )}
      </div>

      <div className="timer-grid">
        <CurrentTask task={task} />
        <TodayLog log={log} />
      </div>
    </section>
  );
}

function CurrentTask({ task }) {
  if (!task || task.estimatedPomodoros === undefined) {
    return (
      <div className="panel">
        <div className="panel-h"><span className="t">Current task</span></div>
        <div className="panel-b dim" style={{ fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
          Pick a task on the right of the controls to track pomodoros against it.
        </div>
      </div>
    );
  }
  const done = task.completedPomodoros;
  const est = task.estimatedPomodoros;
  const due = describeDue(parseUtc(task.dueDate), false);
  return (
    <div className="panel">
      <div className="panel-h"><span className="t">Current task · #{pad2(task.taskNumber)}</span></div>
      <div className="panel-b">
        <div style={{ fontSize: 18, color: "var(--fg-0)", marginBottom: 4 }}>{task.title}</div>
        {task.description && <div className="muted" style={{ fontSize: 12, marginBottom: 16 }}>{task.description}</div>}
        <div className="task-stats">
          <div><div className="cap">Estimated</div><div className="big">{pad2(est)}</div></div>
          <div><div className="cap">Completed</div><div className="big">{pad2(done)}</div></div>
          <div><div className="cap">Due</div><div className="big" style={due.overdue ? { color: "var(--bad)" } : undefined}>{due.text}</div></div>
        </div>
        <div style={{ marginTop: 16 }}>
          <div className="row spread" style={{ marginBottom: 6 }}>
            <span className="cap">Progress</span>
            <span className="cap">{done} / {est} ({Math.min(100, Math.round((done / est) * 100))}%)</span>
          </div>
          <div className="dotbar" style={{ flexWrap: "wrap" }}>
            {Array.from({ length: est }).map((_, i) => (
              <i key={i} className={i < done ? "on" : ""} style={{ width: 16, height: 16 }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TodayLog({ log }) {
  const rows = log.map((s) => {
    const start = parseUtc(s.startedAt);
    const end = s.endedAt ? parseUtc(s.endedAt) : null;
    const mins = end ? Math.max(1, Math.round((end - start) / 60000)) : null;
    const text =
      s.status === "Active" ? "Now · in progress"
      : s.status === "Completed" ? `Focus ${mins}m`
      : `Stopped after ${mins}m · ${s.interruptReason ?? "interrupted"}`;
    const css = s.status === "Active" ? "run" : s.status === "Completed" ? "ok" : "bad";
    return { id: s.id, time: start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), text, task: s.taskTitle, css };
  });
  const doneCount = log.filter((s) => s.status === "Completed").length;

  return (
    <div className="panel">
      <div className="panel-h">
        <span className="t">Today's log</span>
        <div className="right"><span className="cap dim">{pad2(doneCount)} done</span></div>
      </div>
      <div className="panel-b" style={{ padding: 0, maxHeight: 320, overflow: "auto" }}>
        {rows.length === 0 && (
          <div className="dim" style={{ padding: 20, fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
            Nothing yet today. The first one is the hardest.
          </div>
        )}
        {rows.map((r, i) => (
          <div key={r.id} className="row" style={{ padding: "10px 20px", borderBottom: i < rows.length - 1 ? "1px dotted var(--line)" : "none", gap: 12 }}>
            <span className="num" style={{ width: 44, color: "var(--fg-2)" }}>{r.time}</span>
            <span style={{ flex: 1, fontSize: 12 }}>{r.text}</span>
            <span className="cap" style={{ maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.task}</span>
            <span className={`status ${r.css}`} style={{ padding: "2px 6px" }}><span className="dot"></span></span>
          </div>
        ))}
      </div>
    </div>
  );
}
