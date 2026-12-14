import { useEffect, useState } from "react";
import { projects as projectsApi, tasks as tasksApi } from "../api.js";
import TaskForm from "../components/TaskForm.jsx";
import { STATUSES, describeDue, pad2, parseUtc, priorityInfo, statusInfo, toRequest } from "../taskUtils.js";

const TABS = [{ value: "all", label: "All" }, ...STATUSES];

export default function Tasks() {
  const [rows, setRows] = useState([]); // tasks from the API
  const [projectList, setProjectList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  // editing: null = modal closed, "new" = create form, task object = edit form
  const [editing, setEditing] = useState(null);

  // Load tasks + projects from the API.
  async function reload() {
    try {
      const [t, p] = await Promise.all([tasksApi.list(), projectsApi.list()]);
      setRows(t);
      setProjectList(p);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Run once when the screen opens. (`reload` sets state only after the await, which is fine.)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reload(); }, []);

  const projectName = (id) => projectList.find((p) => p.id === id)?.name;

  // Search + tab filter happen here, on every render. No extra state needed.
  const q = search.trim().toLowerCase();
  const matchesSearch = (t) =>
    !q || t.title.toLowerCase().includes(q) || (t.description ?? "").toLowerCase().includes(q) || String(t.taskNumber) === q.replace("#", "");
  const searched = rows.filter(matchesSearch);
  const visible = searched.filter((t) => filter === "all" || t.status === filter);
  const countFor = (value) => (value === "all" ? searched.length : searched.filter((t) => t.status === value).length);

  async function toggleDone(task) {
    const status = task.status === "Completed" ? "NotStarted" : "Completed";
    // Optimistic update: flip it on screen right away, then tell the API.
    setRows(rows.map((t) => (t.id === task.id ? { ...t, status } : t)));
    try {
      await tasksApi.update(task.id, toRequest({ ...task, status }));
    } catch (err) {
      alert(`Could not update task: ${err.message}`);
    }
    reload(); // completing a recurring task creates the next one on the server
  }

  async function handleSave(data) {
    if (editing === "new") await tasksApi.create(data);
    else await tasksApi.update(editing.id, data);
    setEditing(null);
    reload();
  }

  async function handleDelete() {
    await tasksApi.remove(editing.id);
    setEditing(null);
    reload();
  }

  return (
    <section className="page">
      <div className="row spread" style={{ marginBottom: 24 }}>
        <div>
          <span className="cap">Workspace / Tasks</span>
          <h1 style={{ marginTop: 6 }}>
            Tasks{" "}
            <span className="dim" style={{ fontFamily: "var(--font-display)", fontSize: 28, marginLeft: 6 }}>
              · {pad2(visible.length)}
            </span>
          </h1>
        </div>
        <button className="btn primary" onClick={() => setEditing("new")}>+ New task</button>
      </div>

      <div className="tabs-row">
        {TABS.map((tab) => (
          <button key={tab.value} className={`tab ${filter === tab.value ? "on" : ""}`} onClick={() => setFilter(tab.value)}>
            {tab.label} <span className="dim" style={{ marginLeft: 4 }}>{pad2(countFor(tab.value))}</span>
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <input
          className="input"
          placeholder="Search tasks…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 220, padding: "6px 10px", fontSize: 12, margin: "8px 0" }}
        />
      </div>

      <div className="panel">
        {loading ? (
          <Empty title="Loading…" />
        ) : error ? (
          <Empty title="Could not load tasks" note={error} action={<button className="btn sm" onClick={reload}>Retry</button>} />
        ) : visible.length === 0 ? (
          rows.length === 0 ? (
            <Empty title="No tasks yet" note="Small steps count." action={<button className="btn sm primary" onClick={() => setEditing("new")}>+ New task</button>} />
          ) : (
            <Empty title="Nothing matches" note="Try another tab or search." />
          )
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 36 }}></th>
                <th style={{ width: 44 }}>#</th>
                <th>Title</th>
                <th style={{ width: 150 }}>Project</th>
                <th style={{ width: 150 }}>Pomodoros</th>
                <th style={{ width: 100 }}>Due</th>
                <th style={{ width: 100 }}>Priority</th>
                <th style={{ width: 130 }}>Status</th>
                <th style={{ width: 36 }}></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((t) => (
                <TaskTableRow
                  key={t.id}
                  task={t}
                  project={projectName(t.projectId)}
                  onToggle={() => toggleDone(t)}
                  onOpen={() => setEditing(t)}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!loading && !error && (
        <div className="row spread" style={{ marginTop: 16 }}>
          <span className="cap">Showing {visible.length} of {rows.length}</span>
          <span className="cap dim">Click a row to edit</span>
        </div>
      )}

      {editing && (
        <TaskForm
          task={editing === "new" ? null : editing}
          projects={projectList}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

function TaskTableRow({ task, project, onToggle, onOpen }) {
  const done = task.status === "Completed";
  const due = describeDue(parseUtc(task.dueDate), done);
  const status = statusInfo(task.status);
  const priority = priorityInfo(task.priority);

  return (
    <tr onClick={onOpen} style={{ cursor: "pointer" }}>
      <td onClick={(e) => e.stopPropagation()}>
        <span className={`checkbox ${done ? "on" : ""}`} onClick={onToggle} title={done ? "Mark as not done" : "Mark as done"}></span>
      </td>
      <td className="num">{pad2(task.taskNumber)}</td>
      <td className="title" style={done ? { color: "var(--fg-3)", textDecoration: "line-through" } : undefined}>
        {task.title}
        {task.recurrence !== "None" && <span className="cap dim" style={{ marginLeft: 8 }}>↻ {task.recurrence}</span>}
      </td>
      <td>{project ? <span className="tag">{project}</span> : <span className="dim">—</span>}</td>
      <td>
        <div className="row" style={{ gap: 8 }}>
          <div className="dotbar">
            {Array.from({ length: Math.min(task.estimatedPomodoros, 8) }).map((_, i) => (
              <i key={i} className={i < task.completedPomodoros ? "on" : ""} />
            ))}
          </div>
          <span className="num">{task.completedPomodoros}/{task.estimatedPomodoros}</span>
        </div>
      </td>
      <td className="num" style={due.overdue ? { color: "var(--bad)" } : undefined}>{due.text}</td>
      <td><span className={`priority ${priority.css}`}>● {priority.label}</span></td>
      <td>
        <span className={`status ${status.css}`}><span className="dot"></span>{status.label}</span>
      </td>
      <td><button className="iconbtn" title="Edit">⋯</button></td>
    </tr>
  );
}

function Empty({ title, note, action }) {
  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: 220, textAlign: "center", padding: 24 }}>
      <div>
        <div className="dots-bg" style={{ width: 64, height: 64, borderRadius: 6, border: "1px dashed var(--line)", margin: "0 auto" }} />
        <div className="cap" style={{ marginTop: 16 }}>{title}</div>
        {note && <div className="dim" style={{ fontSize: 12, marginTop: 6, fontFamily: "var(--font-serif)", fontStyle: "italic" }}>{note}</div>}
        {action && <div style={{ marginTop: 16 }}>{action}</div>}
      </div>
    </div>
  );
}
