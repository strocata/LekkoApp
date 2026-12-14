import { useState } from "react";
import EmptyState from "../components/EmptyState.jsx";
import TaskForm from "../components/TaskForm.jsx";
import TagChip from "../components/TagChip.jsx";
import TaskTable from "../components/TaskTable.jsx";
import { useTasks } from "../tasks/useTasks.js";
import { STATUSES, pad2 } from "../taskUtils.js";

const TABS = [{ value: "all", label: "All" }, ...STATUSES];

// tagFilter lives in App so the Tags screen can open this screen already filtered by a tag.
export default function Tasks({ tagFilter = null, setTagFilter = () => {} }) {
  // Loading, saving and the "done" checkbox live in a shared hook (also used by the project page).
  const { tasks: rows, projects: projectList, tags, projectName, loading, error, reload, toggleDone, saveTask, deleteTask } = useTasks();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  // editing: null = modal closed, "new" = create form, task object = edit form
  const [editing, setEditing] = useState(null);

  // Search + tab filter happen here, on every render. No extra state needed.
  const q = search.trim().toLowerCase();
  const matchesSearch = (t) =>
    !q || t.title.toLowerCase().includes(q) || (t.description ?? "").toLowerCase().includes(q) || String(t.taskNumber) === q.replace("#", "");
  const matchesTag = (t) => !tagFilter || (t.tags ?? []).some((g) => g.id === tagFilter);
  const searched = rows.filter((t) => matchesSearch(t) && matchesTag(t));
  const visible = searched.filter((t) => filter === "all" || t.status === filter);
  const countFor = (value) => (value === "all" ? searched.length : searched.filter((t) => t.status === value).length);

  async function handleSave(data) {
    await saveTask(editing === "new" ? null : editing, data);
    setEditing(null);
  }

  async function handleDelete() {
    await deleteTask(editing);
    setEditing(null);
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

      {tags.length > 0 && (
        <div className="tag-list" style={{ marginBottom: 16 }}>
          <span className="cap" style={{ marginRight: 4 }}>Tag</span>
          <button type="button" className={`tag-chip toggle ${tagFilter ? "" : "on"}`} onClick={() => setTagFilter(null)}>All</button>
          {tags.map((t) => (
            <TagChip key={t.id} tag={t} selected={tagFilter === t.id} onClick={() => setTagFilter(tagFilter === t.id ? null : t.id)} />
          ))}
        </div>
      )}

      <div className="panel">
        {loading ? (
          <EmptyState title="Loading…" />
        ) : error ? (
          <EmptyState title="Could not load tasks" note={error} action={<button className="btn sm" onClick={reload}>Retry</button>} />
        ) : visible.length === 0 ? (
          rows.length === 0 ? (
            <EmptyState title="No tasks yet" note="Small steps count." action={<button className="btn sm primary" onClick={() => setEditing("new")}>+ New task</button>} />
          ) : (
            <EmptyState title="Nothing matches" note="Try another tab or search." />
          )
        ) : (
          <TaskTable tasks={visible} projectName={projectName} onToggle={toggleDone} onOpen={(t) => setEditing(t)} />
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
          tags={tags}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
