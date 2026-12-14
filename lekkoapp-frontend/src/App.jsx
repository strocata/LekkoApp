import { useEffect, useState } from "react";
import { auth } from "./api.js";
import Login from "./screens/Login.jsx";
import TimerProvider from "./timer/TimerProvider.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";
import Dashboard from "./screens/Dashboard.jsx";
import Tasks from "./screens/Tasks.jsx";
import Projects from "./screens/Projects.jsx";
import ProjectDetail from "./screens/ProjectDetail.jsx";
import Tags from "./screens/Tags.jsx";
import Timer from "./screens/Timer.jsx";

const CRUMBS = {
  dashboard: ["Lekko", "Console", "Dashboard"],
  tasks: ["Lekko", "Workspace", "Tasks"],
  projects: ["Lekko", "Workspace", "Projects"],
  project: ["Lekko", "Workspace", "Projects", "Project"],
  tags: ["Lekko", "Workspace", "Tags"],
  timer: ["Lekko", "Focus", "Pomodoro"],
};

// Theme is remembered between visits. localStorage can throw (private mode),
// so reads and writes are wrapped.
function loadTheme() {
  try {
    return localStorage.getItem("lekko-theme") || "light";
  } catch {
    return "light";
  }
}

export default function App() {
  // `user`: undefined = still checking, null = logged out, object = logged in.
  const [user, setUser] = useState(undefined);
  // `view` = which screen is shown. Changing it re-renders the page.
  const [view, setView] = useState("dashboard");
  const [projectId, setProjectId] = useState(null); // which project the "project" view shows
  const [tagFilter, setTagFilter] = useState(null); // Tasks screen: show only tasks with this tag

  function openTasksWithTag(id) {
    setTagFilter(id);
    setView("tasks");
  }

  function openProject(id) {
    setProjectId(id);
    setView("project");
  }
  const [theme, setTheme] = useState(loadTheme);

  // On first load, ask the API "who am I?". A valid cookie means we skip the login screen.
  useEffect(() => {
    auth
      .me()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    try {
      await auth.logout();
    } finally {
      setUser(null);
      setView("dashboard");
    }
  }

  // Whenever `theme` changes: put it on <body> (the CSS reads data-theme) and save it.
  useEffect(() => {
    document.body.dataset.theme = theme;
    try {
      localStorage.setItem("lekko-theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  // Keyboard shortcuts: 1-4 switch screens, T opens the timer. Only when logged in.
  useEffect(() => {
    if (!user) return;
    const onKey = (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const map = { 1: "dashboard", 2: "tasks", 3: "projects", 4: "tags", t: "timer", T: "timer" };
      if (map[e.key]) setView(map[e.key]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [user]);

  if (user === undefined) {
    return (
      <div className="login-wrap">
        <span className="cap">Loading…</span>
      </div>
    );
  }
  if (user === null) return <Login onLogin={setUser} />;

  // Everything inside <TimerProvider> can use the shared timer (sidebar + Timer screen).
  return (
    <TimerProvider userId={user.id}>
      <div className="app">
        <Sidebar view={view} setView={setView} user={user} onLogout={handleLogout} />
        <main className="main">
          <Topbar crumbs={CRUMBS[view] || ["Lekko"]}>
            <span className="cap dim">⌘K</span>
            <button className="iconbtn" title="Search">⌕</button>
            <button className="iconbtn" title="Notifications">●</button>
            <button
              className="iconbtn"
              title="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? "☾" : "☀"}
            </button>
          </Topbar>
          <div className="view active">
            {view === "dashboard" && <Dashboard user={user} setView={setView} />}
            {view === "tasks" && <Tasks tagFilter={tagFilter} setTagFilter={setTagFilter} />}
            {view === "projects" && <Projects onOpen={openProject} />}
            {view === "project" && projectId && (
              // key: a different project = a fresh component with its own state
              <ProjectDetail key={projectId} projectId={projectId} onBack={() => setView("projects")} />
            )}
            {view === "tags" && <Tags onOpenTag={openTasksWithTag} />}
            {view === "timer" && <Timer />}
          </div>
        </main>
      </div>
    </TimerProvider>
  );
}
