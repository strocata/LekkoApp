// Small helpers shared by the task screens. No React here, just plain JS.

// Values must match the C# enums in LekkoApp.Core/Models/Enums.
// `css` = class for badges in the table, `dot` = color for the dot in drop-downs.
export const STATUSES = [
  { value: "NotStarted", label: "Not started", css: "", dot: "var(--fg-3)" },
  { value: "InProgress", label: "In progress", css: "run", dot: "var(--accent)" },
  { value: "OnHold", label: "On hold", css: "warn", dot: "var(--warn)" },
  { value: "Completed", label: "Completed", css: "ok", dot: "var(--ok)" },
  { value: "Cancelled", label: "Cancelled", css: "bad", dot: "var(--bad)" },
];
export const PRIORITIES = [
  { value: "Low", label: "low", css: "low", dot: "var(--fg-3)" },
  { value: "Medium", label: "medium", css: "med", dot: "var(--fg-1)" },
  { value: "High", label: "high", css: "high", dot: "var(--fg-0)" },
];
export const RECURRENCES = ["None", "Daily", "Weekly", "Monthly"];

export const statusInfo = (v) => STATUSES.find((s) => s.value === v) || STATUSES[0];
export const priorityInfo = (v) => PRIORITIES.find((p) => p.value === v) || PRIORITIES[1];

export const pad2 = (n) => String(n).padStart(2, "0");

// The API stores UTC but returns dates without a "Z", so JS would read them as local time.
export function parseUtc(s) {
  if (!s) return null;
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : s + "Z");
}

// Date -> "2026-12-14" in local time, for <input type="date">.
export function toDateInput(date) {
  if (!date) return "";
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

// "2026-12-14" -> ISO string for the end of that local day (so "today" is never "in the past").
export function fromDateInput(value) {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d, 23, 59, 59).toISOString();
}

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Human label for a due date: Today / Tomorrow / Mon / 14 Dec, plus overdue flag.
export function describeDue(date, done) {
  if (!date) return { text: "—", overdue: false };
  const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000);
  let text;
  if (days === 0) text = "Today";
  else if (days === 1) text = "Tomorrow";
  else if (days === -1) text = "Yesterday";
  else if (days > 1 && days < 7) text = date.toLocaleDateString(undefined, { weekday: "short" });
  else text = date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return { text, overdue: !done && date < new Date() };
}

// The PUT endpoint needs the whole task, not only the changed field.
export function toRequest(task) {
  return {
    title: task.title,
    description: task.description,
    estimatedPomodoros: task.estimatedPomodoros,
    dueDate: task.dueDate ? parseUtc(task.dueDate).toISOString() : null,
    status: task.status,
    priority: task.priority,
    recurrence: task.recurrence,
    projectId: task.projectId,
    tagIds: (task.tags ?? []).map((t) => t.id),
  };
}

// Tag colors: muted tones that read well on both the light and the dark theme.
export const TAG_COLORS = ["#7c8796", "#c0574f", "#c98a2b", "#6f9a4f", "#3f8f8a", "#4f74b3", "#7a5fb0", "#b05f8a"];
