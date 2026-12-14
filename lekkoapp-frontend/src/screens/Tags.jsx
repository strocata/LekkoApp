// Mock data for now; wired to /api/tags in a later step.
const TAGS = ["urgent", "deep-work", "admin", "writing", "review", "bug", "design", "research", "reading", "calls", "errand", "followup"];

export default function Tags() {
  return (
    <section className="page">
      <div className="row spread" style={{ marginBottom: 24 }}>
        <div>
          <span className="cap">Workspace / Tags</span>
          <h1 style={{ marginTop: 6 }}>Tags</h1>
        </div>
        <button className="btn primary">+ New tag</button>
      </div>
      <div className="panel">
        <div className="panel-b">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {TAGS.map((t) => (
              <span key={t} className="tag" style={{ padding: "6px 10px", fontSize: 11 }}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
