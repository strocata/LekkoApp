import Spark from "../components/Spark.jsx";
import TaskRow from "../components/TaskRow.jsx";

// Mock data for now; wired to GET /api/dashboard in a later step.
export default function Dashboard() {
  const today = new Date();
  const dateStr = today.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  const week = [4, 7, 3, 9, 6, 2, 5];
  const dayLabels = ["M", "T", "W", "T", "F", "S", "S"];

  return (
    <section className="page">
      <div className="row spread" style={{ marginBottom: 8 }}>
        <span className="cap">Console / Dashboard</span>
        <span className="cap dim">{dateStr.toUpperCase()}</span>
      </div>
      <h1>Good evening, Pasha.</h1>
      <p className="lede">
        Two tasks remain on the wire today. One Pomodoro running. <span className="serif">Quiet, steady work — that's the whole point.</span>
      </p>

      <div className="stats">
        <div className="stat">
          <div className="lbl">● Pomodoros · today</div>
          <div className="num">04</div>
          <div className="meta">
            <Spark data={week} hotIndex={5} />
            <span>+2 vs yesterday</span>
          </div>
          <div className="corner">01 / 04</div>
        </div>
        <div className="stat">
          <div className="lbl">● Tasks completed</div>
          <div className="num">12</div>
          <div className="meta"><span>this week · 18 total</span></div>
          <div className="corner">02 / 04</div>
        </div>
        <div className="stat">
          <div className="lbl">● In progress</div>
          <div className="num">03</div>
          <div className="meta"><span>across 2 projects</span></div>
          <div className="corner">03 / 04</div>
        </div>
        <div className="stat">
          <div className="lbl">● Focus minutes</div>
          <div className="num">187</div>
          <div className="meta"><span>≈ 3h 07m</span></div>
          <div className="corner">04 / 04</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
        <div className="panel">
          <div className="panel-h">
            <span className="t">Pomodoro Activity · last 7 days</span>
            <div className="right"><span className="cap dim">avg 4.6/day</span></div>
          </div>
          <div className="panel-b">
            <BarChart data={week} labels={dayLabels} />
          </div>
        </div>

        <div className="panel">
          <div className="panel-h">
            <span className="t">Task Status</span>
            <div className="right"><span className="cap dim">12 total</span></div>
          </div>
          <div className="panel-b">
            <StatusList items={[
              { lbl: "In progress", n: 3, pct: 25 },
              { lbl: "Completed",   n: 6, pct: 50 },
              { lbl: "On hold",     n: 2, pct: 16 },
              { lbl: "Not started", n: 1, pct: 9  },
            ]} />
          </div>
        </div>
      </div>

      <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="panel">
          <div className="panel-h">
            <span className="t">Up next</span>
            <div className="right"><a className="cap" style={{ color: "var(--fg-1)" }}>View all →</a></div>
          </div>
          <div className="panel-b" style={{ padding: 0 }}>
            <TaskRow title="Homework" project="Pomodoro App" pomos={[1, 0, 0, 0]} due="Today" />
            <TaskRow title="Do the dishes" project="Personal" pomos={[0, 0, 0, 0]} due="Today" />
            <TaskRow title="Add new tags for projects" project="Pomodoro App" pomos={[1, 1, 0, 0]} due="Tomorrow" />
            <TaskRow title="Create appointment to a dentist" project="Personal" pomos={[1, 1, 1, 0]} due="Fri" last />
          </div>
        </div>

        <div className="panel">
          <div className="panel-h">
            <span className="t">Overdue · 0</span>
            <div className="right"><span className="status ok"><span className="dot"></span>All clear</span></div>
          </div>
          <div className="panel-b" style={{ display: "grid", placeItems: "center", minHeight: 200 }}>
            <div style={{ textAlign: "center" }}>
              <div className="dots-bg" style={{ width: 84, height: 84, borderRadius: 6, border: "1px dashed var(--line)", margin: "0 auto" }} />
              <div className="cap" style={{ marginTop: 16 }}>No overdue tasks</div>
              <div className="dim" style={{ fontSize: 12, marginTop: 6, fontFamily: "var(--font-serif)", fontStyle: "italic" }}>
                Inbox zero is its own reward.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BarChart({ data, labels }) {
  const max = Math.max(...data, 1);
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${data.length}, 1fr)`, alignItems: "end", gap: 12, height: 180 }}>
      {data.map((v, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, height: "100%" }}>
          <div style={{ flex: 1, width: "100%", display: "flex", flexDirection: "column-reverse", alignItems: "center", gap: 2 }}>
            {Array.from({ length: 10 }).map((_, k) => {
              const on = k < Math.round((v / max) * 10);
              return <div key={k} style={{ width: "100%", maxWidth: 28, height: 8, borderRadius: 1, background: on ? "var(--fg-0)" : "var(--bg-2)" }} />;
            })}
          </div>
          <div className="cap" style={{ color: i === data.length - 1 ? "var(--fg-0)" : "var(--fg-3)" }}>
            {labels[i]}<span style={{ marginLeft: 4 }}>{String(v).padStart(2, "0")}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function StatusList({ items }) {
  return (
    <div className="col" style={{ gap: 14 }}>
      {items.map((it, i) => (
        <div key={i}>
          <div className="row spread" style={{ marginBottom: 4 }}>
            <span style={{ fontSize: 12, color: "var(--fg-1)" }}>{it.lbl}</span>
            <span className="cap">{String(it.n).padStart(2, "0")} · {it.pct}%</span>
          </div>
          <div className="bar"><i style={{ width: `${it.pct}%` }} /></div>
        </div>
      ))}
    </div>
  );
}
