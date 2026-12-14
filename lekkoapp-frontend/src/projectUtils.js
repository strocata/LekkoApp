// Helpers for projects. Values match the C# ProjectStatus enum.
export const PROJECT_STATUSES = [
  { value: "NotStarted", label: "Planned", css: "", dot: "var(--fg-3)" },
  { value: "InProgress", label: "Active", css: "ok", dot: "var(--ok)" },
  { value: "OnHold", label: "On hold", css: "warn", dot: "var(--warn)" },
  { value: "Completed", label: "Completed", css: "run", dot: "var(--fg-0)" },
  { value: "Cancelled", label: "Cancelled", css: "bad", dot: "var(--bad)" },
];

export const projectStatusInfo = (v) => PROJECT_STATUSES.find((s) => s.value === v) || PROJECT_STATUSES[0];

// Project start/end are calendar dates. We send "2026-12-14T00:00:00" (no time zone)
// and read back only the first 10 characters, so they never shift a day.
export const toApiDate = (ymd) => `${ymd}T00:00:00`;
export const fromApiDate = (s) => (s ? s.slice(0, 10) : "");

export function parseYmd(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatRange(startYmd, endYmd) {
  const opts = { day: "numeric", month: "short" };
  const s = parseYmd(startYmd);
  const e = parseYmd(endYmd);
  const withYear = s.getFullYear() !== e.getFullYear() ? { ...opts, year: "numeric" } : opts;
  return `${s.toLocaleDateString(undefined, withYear)} → ${e.toLocaleDateString(undefined, { ...opts, year: "numeric" })}`;
}

// "12 days left" / "ends today" / "ended 3 days ago"
export function describeEnd(endYmd) {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((parseYmd(endYmd) - start) / 86400000);
  if (days > 1) return `${days} days left`;
  if (days === 1) return "ends tomorrow";
  if (days === 0) return "ends today";
  return `ended ${-days} ${days === -1 ? "day" : "days"} ago`;
}

// Progress = share of finished tasks. (Pomodoros are shown separately: a task can be
// done in fewer pomodoros than estimated, and that shouldn't leave the project at 0%.)
export function progressOf(stats) {
  return stats.taskCount ? Math.round((stats.completedTaskCount / stats.taskCount) * 100) : 0;
}

// Share of estimated pomodoros already spent, for the pomodoro strip.
export function pomodoroShare(stats) {
  return stats.estimatedPomodoros ? Math.min(1, stats.completedPomodoros / stats.estimatedPomodoros) : 0;
}
