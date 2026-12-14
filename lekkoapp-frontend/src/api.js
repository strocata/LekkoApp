// One place for every call to the backend.
// It is plain `fetch` plus three conveniences: JSON in/out, the auth cookie,
// and an error you can catch when the server says no.

// ASP.NET validation errors look like { title, errors: { Title: ["..."] } }.
function messageFrom(status, body) {
  if (body?.errors) {
    const first = Object.values(body.errors).flat()[0];
    if (first) return first;
  }
  return body?.error || body?.message || body?.title || `Request failed (${status})`;
}

export class ApiError extends Error {
  constructor(status, body) {
    super(messageFrom(status, body));
    this.status = status; // 401 = not logged in, 403 = forbidden, 423 = locked out, ...
    this.body = body;
  }
}

export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: "include", // send/receive the .LekkoApp.Auth cookie
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  // 204 No Content (e.g. logout) has no body; a crashed server may send HTML instead of JSON.
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// Auth endpoints (LekkoApp.API/Controllers/AuthController.cs)
export const auth = {
  me: () => api("/auth/me"),
  login: (email, password, rememberMe) => api("/auth/login", { method: "POST", body: { email, password, rememberMe } }),
  logout: () => api("/auth/logout", { method: "POST" }),
};

// Tasks (LekkoApp.API/Controllers/TasksController.cs)
export const tasks = {
  // The API pages results; one big page is plenty for a personal task list.
  list: () => api("/tasks?pageSize=500"),
  create: (data) => api("/tasks", { method: "POST", body: data }),
  update: (id, data) => api(`/tasks/${id}`, { method: "PUT", body: data }),
  remove: (id) => api(`/tasks/${id}`, { method: "DELETE" }),
};

// Pomodoro sessions (LekkoApp.API/Controllers/TimerLogController.cs)
export const timerLog = {
  start: (taskId) => api("/timerlog/start", { method: "POST", body: { taskId, pomodoroType: "Work" } }),
  complete: (sessionId) => api("/timerlog/complete", { method: "POST", body: { sessionId } }),
  interrupt: (sessionId, reason) => api("/timerlog/interrupt", { method: "POST", body: { sessionId, reason } }),
  // sessions since a moment in time (we pass local midnight = "today")
  since: (date) => api(`/timerlog/sessions?from=${encodeURIComponent(date.toISOString())}`),
};

// Tags (LekkoApp.API/Controllers/TagsController.cs)
export const tags = {
  list: () => api("/tags"), // [{ id, name, color, taskCount }]
  create: (name, color) => api("/tags", { method: "POST", body: { name, color } }),
  update: (id, name, color) => api(`/tags/${id}`, { method: "PUT", body: { name, color } }),
  remove: (id) => api(`/tags/${id}`, { method: "DELETE" }), // removed from its tasks too
};

// Dashboard (LekkoApp.API/Controllers/DashboardController.cs)
// getTimezoneOffset() is minutes *behind* UTC (-120 for UTC+2), the API wants minutes ahead.
export const dashboard = {
  get: () => api(`/dashboard?utcOffsetMinutes=${-new Date().getTimezoneOffset()}`),
};

// Projects (LekkoApp.API/Controllers/ProjectsController.cs)
export const projects = {
  list: () => api("/projects"),
  get: (id) => api(`/projects/${id}`),
  create: (data) => api("/projects", { method: "POST", body: data }),
  update: (id, data) => api(`/projects/${id}`, { method: "PUT", body: data }),
  remove: (id) => api(`/projects/${id}`, { method: "DELETE" }), // its tasks are kept, without a project
};
