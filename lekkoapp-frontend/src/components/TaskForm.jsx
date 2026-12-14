import { useEffect, useState } from "react";
import { PRIORITIES, RECURRENCES, STATUSES, fromDateInput, parseUtc, toDateInput } from "../taskUtils.js";
import DatePicker from "./DatePicker.jsx";
import Select from "./Select.jsx";
import TagChip from "./TagChip.jsx";

// Modal form for creating (task = null) or editing (task = object) a task.
// It doesn't call the API itself: it hands the data to onSave / onDelete,
// and the Tasks screen decides what to do with it.
// `defaults` pre-fills a new task, e.g. { projectId } when adding from a project page.
export default function TaskForm({ task, defaults, projects, tags = [], onSave, onDelete, onClose }) {
  const isEdit = Boolean(task);

  // One state object for the whole form. `set("title")` makes an onChange handler for that field.
  const [form, setForm] = useState(() => ({
    title: task?.title ?? "",
    description: task?.description ?? "",
    estimatedPomodoros: task?.estimatedPomodoros ?? 1,
    due: toDateInput(parseUtc(task?.dueDate)),
    status: task?.status ?? "NotStarted",
    priority: task?.priority ?? "Medium",
    recurrence: task?.recurrence ?? "None",
    projectId: task?.projectId ?? defaults?.projectId ?? "",
    tagIds: (task?.tags ?? []).map((t) => t.id),
  }));
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  // Our <Select> hands back the value itself, not an event.
  const pick = (field) => (value) => setForm({ ...form, [field]: value });

  const projectOptions = [{ value: "", label: "— none —" }, ...projects.map((p) => ({ value: p.id, label: p.name }))];
  const priorityOptions = PRIORITIES.map((p) => ({ value: p.value, label: p.value, dot: p.dot }));
  const recurrenceOptions = RECURRENCES.map((r) => ({ value: r, label: r === "None" ? "Never" : r }));

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Esc closes the modal.
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    run(() =>
      onSave({
        title: form.title.trim(),
        description: form.description.trim() || null,
        estimatedPomodoros: Number(form.estimatedPomodoros),
        dueDate: fromDateInput(form.due),
        status: form.status,
        priority: form.priority,
        recurrence: form.recurrence,
        projectId: form.projectId || null,
        tagIds: form.tagIds,
      }),
    );
  }

  function handleDelete() {
    if (window.confirm(`Delete "${task.title}"?`)) run(onDelete);
  }

  return (
    // Clicking the dark backdrop closes; clicks inside the card don't (stopPropagation).
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="panel modal" onSubmit={handleSubmit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="panel-h">
          <span className="t">{isEdit ? `Edit task · #${String(task.taskNumber).padStart(2, "0")}` : "New task"}</span>
          <div className="right">
            <button type="button" className="iconbtn" title="Close (Esc)" onClick={onClose}>×</button>
          </div>
        </div>

        <div className="panel-b col" style={{ gap: 16 }}>
          <div className="field">
            <label htmlFor="t-title">Title</label>
            <input id="t-title" className="input" required maxLength={50} autoFocus value={form.title} onChange={set("title")} />
          </div>

          <div className="field">
            <label htmlFor="t-desc">Description</label>
            <textarea id="t-desc" className="textarea" rows={3} maxLength={300} value={form.description} onChange={set("description")} />
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="t-project">Project</label>
              <Select id="t-project" value={form.projectId} options={projectOptions} onChange={pick("projectId")} />
            </div>
            <div className="field">
              <label htmlFor="t-due">Due date</label>
              <DatePicker id="t-due" value={form.due} onChange={pick("due")} min={toDateInput(new Date())} />
            </div>
            <div className="field">
              <label htmlFor="t-status">Status</label>
              <Select id="t-status" value={form.status} options={STATUSES} onChange={pick("status")} />
            </div>
            <div className="field">
              <label htmlFor="t-priority">Priority</label>
              <Select id="t-priority" value={form.priority} options={priorityOptions} onChange={pick("priority")} />
            </div>
            <div className="field">
              <label htmlFor="t-pomos">Pomodoros (estimate)</label>
              <input id="t-pomos" className="input" type="number" min={1} max={20} required value={form.estimatedPomodoros} onChange={set("estimatedPomodoros")} />
            </div>
            <div className="field">
              <label htmlFor="t-rec">Repeats</label>
              <Select id="t-rec" value={form.recurrence} options={recurrenceOptions} onChange={pick("recurrence")} />
            </div>
          </div>

          {tags.length > 0 && (
            <div className="field">
              <label>Tags</label>
              <div className="tag-list">
                {tags.map((t) => {
                  const on = form.tagIds.includes(t.id);
                  const toggle = () =>
                    setForm({ ...form, tagIds: on ? form.tagIds.filter((id) => id !== t.id) : [...form.tagIds, t.id] });
                  return <TagChip key={t.id} tag={t} selected={on} onClick={toggle} />;
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="status bad" role="alert" style={{ justifyContent: "flex-start", padding: "8px 10px" }}>
              <span className="dot"></span>
              {error}
            </div>
          )}
        </div>

        <div className="modal-foot">
          {isEdit && (
            <button type="button" className="btn danger" disabled={busy} onClick={handleDelete}>Delete</button>
          )}
          <div style={{ flex: 1 }} />
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? "Saving…" : isEdit ? "Save" : "Create task"}
          </button>
        </div>
      </form>
    </div>
  );
}
