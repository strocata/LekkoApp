import TaskRow from "../components/TaskRow.jsx";

// Mock data for now.
export default function ProjectDetail() {
  return (
    <section className="page">
      <div className="row spread" style={{ marginBottom: 8 }}>
        <span className="cap">Projects / Pomodoro App</span>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn ghost">Pause</button>
          <button className="btn">Complete</button>
          <button className="btn primary">+ Add task</button>
        </div>
      </div>
      <h1>Pomodoro App <span className="status ok" style={{ marginLeft: 12, verticalAlign: "middle" }}><span className="dot"></span>Active</span></h1>
      <p className="lede">MVP pomodoro app with tasks and analytics. Started Feb 14 · ends Jun 14.</p>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-h">
          <span className="t">Project Progress · 18 / 24 pomodoros</span>
          <div className="right"><span className="cap">75%</span></div>
        </div>
        <div className="panel-b">
          <div className="dotbar" style={{ flexWrap: "wrap", gap: 4 }}>
            {Array.from({ length: 24 }).map((_, i) => <i key={i} className={i < 18 ? "on" : ""} style={{ width: 14, height: 14 }} />)}
          </div>
          <div className="row spread" style={{ marginTop: 16 }}>
            <span className="cap">Tasks completed: 6 / 10</span>
            <span className="cap">Last activity: 2 hours ago</span>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-h">
          <span className="t">Current milestone · Pomodoro Engine</span>
          <div className="right">
            <span className="cap">Due 14 Jun</span>
            <button className="btn sm primary">Focus milestone</button>
          </div>
        </div>
        <div className="panel-b">
          <div className="row spread" style={{ marginBottom: 8 }}>
            <span className="cap">Tasks 6 / 10</span>
            <span className="cap">60%</span>
          </div>
          <div className="bar"><i style={{ width: "60%" }} /></div>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-h">
          <span className="t">Tasks · 4 open</span>
          <div className="right"><button className="btn sm">+ Add task</button></div>
        </div>
        <div className="panel-b" style={{ padding: 0 }}>
          <TaskRow title="Do the dishes" project="Personal" pomos={[0, 0, 0, 0]} due="Today" />
          <TaskRow title="Refactor TaskRepository" project="Engine" pomos={[1, 1, 1, 1]} due="Mon" />
          <TaskRow title="Wire dashboard charts" project="Engine" pomos={[1, 1, 0, 0]} due="Wed" last />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
        <div className="panel"><div className="panel-h"><span className="t">Today</span></div><div className="panel-b"><div className="num" style={{ fontFamily: "var(--font-display)", fontSize: 48 }}>05</div><div className="cap">pomodoros</div></div></div>
        <div className="panel"><div className="panel-h"><span className="t">This week</span></div><div className="panel-b"><div className="num" style={{ fontFamily: "var(--font-display)", fontSize: 48 }}>18</div><div className="cap">pomodoros</div></div></div>
        <div className="panel"><div className="panel-h"><span className="t">Last activity</span></div><div className="panel-b"><div className="num" style={{ fontFamily: "var(--font-display)", fontSize: 48 }}>02h</div><div className="cap">ago</div></div></div>
      </div>
    </section>
  );
}
