import { useCallback, useEffect, useState } from "react";
import { tags as tagsApi } from "../api.js";
import EmptyState from "../components/EmptyState.jsx";
import { TAG_COLORS, pad2 } from "../taskUtils.js";

// Tags: create, rename / recolor (inline), delete, and jump to the tasks that use a tag.
export default function Tags({ onOpenTag }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null); // which row is in edit mode

  const reload = useCallback(async () => {
    try {
      setList(await tagsApi.list());
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reload(); }, [reload]);

  async function handleCreate(name, color) {
    await tagsApi.create(name, color);
    await reload();
  }
  async function handleUpdate(tag, name, color) {
    await tagsApi.update(tag.id, name, color);
    setEditingId(null);
    await reload();
  }
  async function handleDelete(tag) {
    const used = tag.taskCount ? `\n\nIt will be removed from ${tag.taskCount} ${tag.taskCount === 1 ? "task" : "tasks"} (the tasks stay).` : "";
    if (!window.confirm(`Delete tag "${tag.name}"?${used}`)) return;
    try {
      await tagsApi.remove(tag.id);
    } catch (err) {
      alert(`Could not delete: ${err.message}`);
    }
    reload();
  }

  return (
    <section className="page">
      <div className="row spread" style={{ marginBottom: 24 }}>
        <div>
          <span className="cap">Workspace / Tags</span>
          <h1 style={{ marginTop: 6 }}>
            Tags{" "}
            <span className="dim" style={{ fontFamily: "var(--font-display)", fontSize: 28, marginLeft: 6 }}>· {pad2(list.length)}</span>
          </h1>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-h"><span className="t">New tag</span></div>
        <div className="panel-b">
          {/* key: after a successful create the form remounts empty */}
          <TagEditor key={list.length} submitLabel="+ Add tag" onSubmit={handleCreate} />
        </div>
      </div>

      <div className="panel">
        <div className="panel-h">
          <span className="t">Your tags</span>
          <div className="right"><span className="cap dim">click a count to see its tasks</span></div>
        </div>
        {loading ? (
          <EmptyState title="Loading…" />
        ) : error ? (
          <EmptyState title="Could not load tags" note={error} action={<button className="btn sm" onClick={reload}>Retry</button>} />
        ) : list.length === 0 ? (
          <EmptyState title="No tags yet" note="Labels like 'bug' or 'deep-work' make tasks easy to find." />
        ) : (
          <div>
            {list.map((tag) =>
              editingId === tag.id ? (
                <div key={tag.id} className="tag-row editing">
                  <TagEditor
                    initialName={tag.name}
                    initialColor={tag.color}
                    submitLabel="Save"
                    onSubmit={(name, color) => handleUpdate(tag, name, color)}
                    onCancel={() => setEditingId(null)}
                  />
                </div>
              ) : (
                <div key={tag.id} className="tag-row">
                  <span className="tag-dot big" style={{ background: tag.color }} />
                  <span className="tag-row-name">{tag.name}</span>
                  <button className="linkbtn cap" onClick={() => onOpenTag(tag.id)} disabled={!tag.taskCount}>
                    {tag.taskCount ? `${tag.taskCount} ${tag.taskCount === 1 ? "task" : "tasks"} →` : "unused"}
                  </button>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn sm ghost" onClick={() => setEditingId(tag.id)}>Edit</button>
                    <button className="btn sm danger" onClick={() => handleDelete(tag)}>Delete</button>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>
    </section>
  );
}

// Name field + color swatches. Used for both "new tag" and inline edit.
function TagEditor({ initialName = "", initialColor = TAG_COLORS[5], submitLabel, onSubmit, onCancel }) {
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError("");
    try {
      await onSubmit(name.trim(), color);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="tag-editor" onSubmit={handleSubmit} onKeyDown={(e) => e.key === "Escape" && onCancel?.()}>
      <span className="tag-dot big" style={{ background: color }} />
      <input
        className="input"
        placeholder="Tag name, e.g. deep-work"
        maxLength={50}
        autoFocus={Boolean(onCancel)}
        value={name}
        onChange={(e) => setName(e.target.value)}
        style={{ maxWidth: 260 }}
      />
      <div className="swatches" role="radiogroup" aria-label="Color">
        {TAG_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={c === color}
            className={`swatch ${c === color ? "on" : ""}`}
            style={{ background: c }}
            title={c}
            onClick={() => setColor(c)}
          />
        ))}
      </div>
      <div style={{ flex: 1 }} />
      {onCancel && <button type="button" className="btn sm ghost" onClick={onCancel}>Cancel</button>}
      <button type="submit" className="btn sm primary" disabled={busy || !name.trim()}>{submitLabel}</button>
      {error && (
        <div className="status bad" role="alert" style={{ width: "100%", justifyContent: "flex-start", padding: "6px 10px" }}>
          <span className="dot"></span>
          {error}
        </div>
      )}
    </form>
  );
}
