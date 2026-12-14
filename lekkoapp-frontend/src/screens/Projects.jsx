import { useCallback, useEffect, useState } from "react";
import { projects as projectsApi } from "../api.js";
import EmptyState from "../components/EmptyState.jsx";
import ProjectForm from "../components/ProjectForm.jsx";
import { PROJECT_STATUSES, describeEnd, formatRange, fromApiDate, progressOf, projectStatusInfo } from "../projectUtils.js";
import { pad2 } from "../taskUtils.js";

const TABS = [{ value: "all", label: "All" }, ...PROJECT_STATUSES];

export default function Projects({ onOpen }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [creating, setCreating] = useState(false);

  const reload = useCallback(async () => {
    try {
      setList(await projectsApi.list());
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reload(); }, [reload]);

  const visible = list.filter((p) => filter === "all" || p.status === filter);
  const countFor = (value) => (value === "all" ? list.length : list.filter((p) => p.status === value).length);

  async function handleCreate(data) {
    const created = await projectsApi.create(data);
    setCreating(false);
    onOpen(created.id); // go straight to the new project
  }

  return (
    <section className="page">
      <div className="row spread" style={{ marginBottom: 24 }}>
        <div>
          <span className="cap">Workspace / Projects</span>
          <h1 style={{ marginTop: 6 }}>
            Projects{" "}
            <span className="dim" style={{ fontFamily: "var(--font-display)", fontSize: 28, marginLeft: 6 }}>· {pad2(visible.length)}</span>
          </h1>
        </div>
        <button className="btn primary" onClick={() => setCreating(true)}>+ New project</button>
      </div>

      {list.length > 0 && (
        <div className="tabs-row">
          {TABS.map((tab) => (
            <button key={tab.value} className={`tab ${filter === tab.value ? "on" : ""}`} onClick={() => setFilter(tab.value)}>
              {tab.label} <span className="dim" style={{ marginLeft: 4 }}>{pad2(countFor(tab.value))}</span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="panel"><EmptyState title="Loading…" /></div>
      ) : error ? (
        <div className="panel">
          <EmptyState title="Could not load projects" note={error} action={<button className="btn sm" onClick={reload}>Retry</button>} />
        </div>
      ) : list.length === 0 ? (
        <div className="panel">
          <EmptyState
            title="No projects yet"
            note="Group related tasks and watch them add up."
            action={<button className="btn sm primary" onClick={() => setCreating(true)}>+ New project</button>}
          />
        </div>
      ) : visible.length === 0 ? (
        <div className="panel"><EmptyState title="Nothing here" note="Try another tab." /></div>
      ) : (
        <div className="project-grid">
          {visible.map((p) => (
            <ProjectCard key={p.id} project={p} onOpen={() => onOpen(p.id)} />
          ))}
        </div>
      )}

      {creating && <ProjectForm project={null} onSave={handleCreate} onClose={() => setCreating(false)} />}
    </section>
  );
}

function ProjectCard({ project, onOpen }) {
  const s = project.stats;
  const pct = progressOf(s);
  const status = projectStatusInfo(project.status);
  const start = fromApiDate(project.startDate);
  const end = fromApiDate(project.endDate);
  const finished = project.status === "Completed" || project.status === "Cancelled";

  return (
    <button type="button" className="panel project-card" onClick={onOpen}>
      <div className="panel-h">
        <span className="t" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{project.name}</span>
        <div className="right">
          <span className={`status ${status.css}`}><span className="dot"></span>{status.label}</span>
        </div>
      </div>
      <div className="panel-b">
        <p className="muted project-desc">{project.description || <span className="dim">No description</span>}</p>
        <div className="row spread" style={{ marginBottom: 6 }}>
          <span className="cap">Tasks done</span>
          <span className="num">{pad2(s.completedTaskCount)} / {pad2(s.taskCount)}</span>
        </div>
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        <div className="row spread" style={{ marginTop: 16, paddingTop: 12, borderTop: "1px dotted var(--line)" }}>
          <span className="cap">Pomodoros · {s.completedPomodoros}/{s.estimatedPomodoros}</span>
          <span className="cap">{pct}%</span>
        </div>
        <div className="row spread" style={{ marginTop: 8 }}>
          <span className="cap dim">{formatRange(start, end)}</span>
          {!finished && <span className="cap dim">{describeEnd(end)}</span>}
        </div>
      </div>
    </button>
  );
}
