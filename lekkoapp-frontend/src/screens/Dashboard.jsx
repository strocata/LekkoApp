import { useEffect, useState } from "react";
import { dashboard as dashboardApi, projects as projectsApi } from "../api.js";
import Spark from "../components/Spark.jsx";
import { STATUSES, describeDue, pad2, parseUtc, statusInfo } from "../taskUtils.js";
import { useTimer } from "../timer/TimerContext.js";

// "2026-12-14" (a calendar date from the API) -> local Date, without time-zone shifting.
const parseDay = (s) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};

function greeting(email) {
  const h = new Date().getHours();
  const part = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const raw = email.split("@")[0].split(/[._-]/)[0];
  return `${part}, ${raw.charAt(0).toUpperCase()}${raw.slice(1)}.`;
}

export default function Dashboard({ user, setView }) {
  const timer = useTimer();
  const [data, setData] = useState(null);
  const [projectList, setProjectList] = useState([]);
  const [error, setError] = useState("");

  // Load on open, and again whenever the timer writes a session (timer.version).
  useEffect(() => {
    let cancelled = false;
    Promise.all([dashboardApi.get(), projectsApi.list()])
      .then(([d, p]) => {
        if (cancelled) return;
        setData(d);
        setProjectList(p);
        setError("");
      })
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [timer.version]);

  const dateStr = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return (
    <section className="page">
      <div className="row spread" style={{ marginBottom: 8 }}>
        <span className="cap">Console / Dashboard</span>
        <span className="cap dim">{dateStr.toUpperCase()}</span>
      </div>
      <h1>{greeting(user.email)}</h1>

      {error ? (
        <div className="panel" style={{ marginTop: 24 }}>
          <div className="panel-b row spread">
            <span className="status bad"><span className="dot"></span>Could not load the dashboard: {error}</span>
          </div>
        </div>
      ) : !data ? (
        <p className="lede"><span className="cap">Loading…</span></p>
      ) : (
        <DashboardBody data={data} timer={timer} projectList={projectList} setView={setView} />
      )}
    </section>
  );
}

function DashboardBody({ data, timer, projectList, setView }) {
  const t = data.totals;
  const days = data.pomodorosByDay.map((d) => ({ date: parseDay(d.date), count: d.count }));
  const counts = days.map((d) => d.count);
  const yesterday = counts[counts.length - 2] ?? 0;
  const diff = t.pomodorosToday - yesterday;
  const projectName = (id) => projectList.find((p) => p.id === id)?.name;

  const open = t.totalTasks - t.completedTasks;
  const sentence = [
    t.inProgressTasks === 0 ? "Nothing in progress right now." : `${t.inProgressTasks} ${t.inProgressTasks === 1 ? "task" : "tasks"} in progress.`,
    timer.running ? `${timer.mode === "focus" ? "A Pomodoro" : "A break"} is running.` : null,
    t.overdueTasks > 0 ? `${t.overdueTasks} overdue.` : null,
  ].filter(Boolean).join(" ");

  // Status breakdown: every status, in a fixed order, with its share of all tasks.
  const statusRows = STATUSES.map((s) => {
    const n = data.tasksByStatus.find((x) => x.status === s.value)?.count ?? 0;
    return { lbl: s.label, n, pct: t.totalTasks ? Math.round((n / t.totalTasks) * 100) : 0 };
  });

  return (
    <>
      <p className="lede">
        {sentence} <span className="serif">Quiet, steady work — that's the whole point.</span>
      </p>

      <div className="stats">
        <div className="stat">
          <div className="lbl">● Pomodoros · today</div>
          <div className="num">{pad2(t.pomodorosToday)}</div>
          <div className="meta">
            <Spark data={counts} hotIndex={counts.length - 1} />
            <span>{diff === 0 ? "same as yesterday" : `${diff > 0 ? "+" : ""}${diff} vs yesterday`}</span>
          </div>
          <div className="corner">01 / 04</div>
        </div>
        <div className="stat">
          <div className="lbl">● Tasks completed</div>
          <div className="num">{pad2(t.completedTasks)}</div>
          <div className="meta"><span>of {t.totalTasks} total · {open} open</span></div>
          <div className="corner">02 / 04</div>
        </div>
        <div className="stat">
          <div className="lbl">● In progress</div>
          <div className="num">{pad2(t.inProgressTasks)}</div>
          <div className="meta"><span>{t.totalProjects} {t.totalProjects === 1 ? "project" : "projects"}</span></div>
          <div className="corner">03 / 04</div>
        </div>
        <div className="stat">
          <div className="lbl">● Focus minutes</div>
          <div className="num">{t.focusMinutesToday}</div>
          <div className="meta"><span>today · ≈ {Math.floor(t.focusMinutesToday / 60)}h {pad2(t.focusMinutesToday % 60)}m</span></div>
          <div className="corner">04 / 04</div>
        </div>
      </div>

      <div className="dash-grid wide-left">
        <div className="panel">
          <div className="panel-h">
            <span className="t">Pomodoro Activity · last 7 days</span>
            <div className="right"><span className="cap dim">avg {t.avgPomodorosPerDay}/day · {t.pomodorosThisWeek} total</span></div>
          </div>
          <div className="panel-b">
            <BarChart days={days} />
          </div>
        </div>

        <div className="panel">
          <div className="panel-h">
            <span className="t">Task Status</span>
            <div className="right"><span className="cap dim">{t.totalTasks} total</span></div>
          </div>
          <div className="panel-b">
            <div className="col" style={{ gap: 14 }}>
              {statusRows.map((it) => (
                <div key={it.lbl}>
                  <div className="row spread" style={{ marginBottom: 4 }}>
                    <span style={{ fontSize: 12, color: "var(--fg-1)" }}>{it.lbl}</span>
                    <span className="cap">{pad2(it.n)} · {it.pct}%</span>
                  </div>
                  <div className="bar"><i style={{ width: `${it.pct}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="dash-grid" style={{ marginTop: 16 }}>
        <div className="panel">
          <div className="panel-h">
            <span className="t">Up next</span>
            <div className="right">
              <button className="linkbtn cap" onClick={() => setView("tasks")}>View all →</button>
            </div>
          </div>
          <div className="panel-b" style={{ padding: 0 }}>
            {data.upNext.length === 0 ? (
              <EmptyNote title="Nothing queued" note="Add a task and it shows up here." />
            ) : (
              data.upNext.map((task, i) => (
                <SummaryRow key={task.id} task={task} project={projectName(task.projectId)} last={i === data.upNext.length - 1} onOpen={() => setView("tasks")} />
              ))
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-h">
            <span className="t">Overdue · {t.overdueTasks}</span>
            <div className="right">
              {t.overdueTasks === 0 ? (
                <span className="status ok"><span className="dot"></span>All clear</span>
              ) : (
                <span className="status bad"><span className="dot"></span>Needs attention</span>
              )}
            </div>
          </div>
          <div className="panel-b" style={{ padding: 0 }}>
            {data.overdueTasks.length === 0 ? (
              <EmptyNote title="No overdue tasks" note="Inbox zero is its own reward." />
            ) : (
              data.overdueTasks.map((task, i) => (
                <SummaryRow key={task.id} task={task} project={projectName(task.projectId)} last={i === data.overdueTasks.length - 1} onOpen={() => setView("tasks")} />
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// 7 columns of 10 LED segments; today is the last column.
function BarChart({ days }) {
  const max = Math.max(...days.map((d) => d.count), 1);
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${days.length}, 1fr)`, alignItems: "end", gap: 12, height: 180 }}>
      {days.map((d, i) => {
        const isToday = i === days.length - 1;
        const lit = Math.round((d.count / max) * 10);
        return (
          <div key={i} title={`${d.date.toLocaleDateString()} · ${d.count} pomodoros`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, height: "100%" }}>
            <div style={{ flex: 1, width: "100%", display: "flex", flexDirection: "column-reverse", alignItems: "center", gap: 2 }}>
              {Array.from({ length: 10 }).map((_, k) => (
                <div key={k} style={{ width: "100%", maxWidth: 28, height: 8, borderRadius: 1, background: k < lit ? "var(--fg-0)" : "var(--bg-2)" }} />
              ))}
            </div>
            <div className="cap" style={{ color: isToday ? "var(--fg-0)" : "var(--fg-3)", whiteSpace: "nowrap" }}>
              {d.date.toLocaleDateString(undefined, { weekday: "narrow" })}
              <span style={{ marginLeft: 4 }}>{pad2(d.count)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SummaryRow({ task, project, last, onOpen }) {
  const due = describeDue(parseUtc(task.dueDate), task.status === "Completed");
  const status = statusInfo(task.status);
  const dots = Math.min(task.estimatedPomodoros, 8);
  return (
    <button type="button" className="summary-row" onClick={onOpen} style={last ? { borderBottom: "none" } : undefined}>
      <span className={`status ${status.css}`} style={{ padding: "2px 6px" }} title={status.label}><span className="dot"></span></span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="title">{task.title}</div>
        <div className="cap" style={{ marginTop: 2 }}>
          #{pad2(task.taskNumber)}
          {project && ` · ${project}`}
          {task.dueDate && <span style={due.overdue ? { color: "var(--bad)" } : undefined}> · due {due.text}</span>}
        </div>
      </div>
      <div className="dotbar" title={`${task.completedPomodoros} / ${task.estimatedPomodoros} pomodoros`}>
        {Array.from({ length: dots }).map((_, i) => (
          <i key={i} className={i < task.completedPomodoros ? "on" : ""} />
        ))}
      </div>
    </button>
  );
}

function EmptyNote({ title, note }) {
  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: 200, textAlign: "center", padding: 20 }}>
      <div>
        <div className="dots-bg" style={{ width: 84, height: 84, borderRadius: 6, border: "1px dashed var(--line)", margin: "0 auto" }} />
        <div className="cap" style={{ marginTop: 16 }}>{title}</div>
        <div className="dim" style={{ fontSize: 12, marginTop: 6, fontFamily: "var(--font-serif)", fontStyle: "italic" }}>{note}</div>
      </div>
    </div>
  );
}
