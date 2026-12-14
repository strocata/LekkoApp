// Mock data for now; wired to /api/projects in a later step.
export default function Projects({ setView }) {
  const projects = [
    { id: 1, name: "Pomodoro App", desc: "MVP pomodoro app with tasks and analytics", status: "Active", tasks: 6, pomos: 18, total: 24 },
    { id: 2, name: "Personal", desc: "Errands, appointments, household", status: "Active", tasks: 4, pomos: 5, total: 7 },
    { id: 3, name: "Reading list 2026", desc: "Long-form reading queue", status: "Planned", tasks: 12, pomos: 0, total: 24 },
  ];
  return (
    <section className="page">
      <div className="row spread" style={{ marginBottom: 24 }}>
        <div>
          <span className="cap">Workspace / Projects</span>
          <h1 style={{ marginTop: 6 }}>Projects</h1>
        </div>
        <button className="btn primary">+ New project</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
        {projects.map((p) => (
          <ProjectCard key={p.id} {...p} onOpen={() => setView("project")} />
        ))}
      </div>
    </section>
  );
}

function ProjectCard({ name, desc, status, tasks, pomos, total, onOpen }) {
  const pct = Math.round((pomos / total) * 100);
  return (
    <div className="panel" onClick={onOpen} style={{ cursor: "pointer" }}>
      <div className="panel-h">
        <span className="t">{name}</span>
        <div className="right">
          <span className={`status ${status === "Active" ? "ok" : ""}`}><span className="dot"></span>{status}</span>
        </div>
      </div>
      <div className="panel-b">
        <p className="muted" style={{ margin: "0 0 16px", fontSize: 12 }}>{desc}</p>
        <div className="row spread" style={{ marginBottom: 6 }}>
          <span className="cap">Pomodoros</span>
          <span className="num">{String(pomos).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
        </div>
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        <div className="row spread" style={{ marginTop: 16, paddingTop: 12, borderTop: "1px dotted var(--line)" }}>
          <span className="cap">Tasks · {tasks}</span>
          <span className="cap">{pct}%</span>
        </div>
      </div>
    </div>
  );
}

