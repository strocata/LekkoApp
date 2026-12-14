import { useEffect, useState } from "react";
import { PROJECT_STATUSES, fromApiDate, toApiDate } from "../projectUtils.js";
import { toDateInput } from "../taskUtils.js";
import DatePicker from "./DatePicker.jsx";
import Select from "./Select.jsx";

// Modal form for creating (project = null) or editing a project.
// Like TaskForm, it hands the data to onSave / onDelete; the screen calls the API.
export default function ProjectForm({ project, onSave, onDelete, onClose }) {
  const isEdit = Boolean(project);
  // The initializer runs once, on open, so "today" is read only then (not on every render).
  const [form, setForm] = useState(() => {
    const now = new Date();
    const inAMonth = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);
    return {
      name: project?.name ?? "",
      description: project?.description ?? "",
      start: fromApiDate(project?.startDate) || toDateInput(now),
      end: fromApiDate(project?.endDate) || toDateInput(inAMonth),
      status: project?.status ?? "InProgress",
    };
  });
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const pick = (field) => (value) => setForm({ ...form, [field]: value });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    if (!form.start || !form.end) return setError("Pick both a start and an end date.");
    if (form.end < form.start) return setError("The end date is before the start date.");
    run(() =>
      onSave({
        name: form.name.trim(),
        description: form.description.trim() || null,
        startDate: toApiDate(form.start),
        endDate: toApiDate(form.end),
        status: form.status,
      }),
    );
  }

  function handleDelete() {
    if (window.confirm(`Delete project "${project.name}"?\n\nIts tasks are kept, they just won't belong to a project anymore.`)) run(onDelete);
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="panel modal" onSubmit={handleSubmit} onMouseDown={(e) => e.stopPropagation()}>
        <div className="panel-h">
          <span className="t">{isEdit ? "Edit project" : "New project"}</span>
          <div className="right">
            <button type="button" className="iconbtn" title="Close (Esc)" onClick={onClose}>×</button>
          </div>
        </div>

        <div className="panel-b col" style={{ gap: 16 }}>
          <div className="field">
            <label htmlFor="p-name">Name</label>
            <input id="p-name" className="input" required maxLength={50} autoFocus value={form.name} onChange={set("name")} />
          </div>
          <div className="field">
            <label htmlFor="p-desc">Description</label>
            <textarea id="p-desc" className="textarea" rows={3} maxLength={300} value={form.description} onChange={set("description")} />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="p-start">Starts</label>
              <DatePicker id="p-start" value={form.start} onChange={pick("start")} placeholder="Pick a date" />
            </div>
            <div className="field">
              <label htmlFor="p-end">Ends</label>
              <DatePicker id="p-end" value={form.end} onChange={pick("end")} min={form.start || undefined} placeholder="Pick a date" />
            </div>
            <div className="field">
              <label htmlFor="p-status">Status</label>
              <Select id="p-status" value={form.status} options={PROJECT_STATUSES} onChange={pick("status")} />
            </div>
          </div>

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
            {busy ? "Saving…" : isEdit ? "Save" : "Create project"}
          </button>
        </div>
      </form>
    </div>
  );
}
