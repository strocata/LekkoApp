// Placeholder for empty lists, loading and error states.
export default function EmptyState({ title, note, action }) {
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
