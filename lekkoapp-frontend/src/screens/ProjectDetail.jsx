import { useCallback, useEffect, useState } from "react";
import { projects as projectsApi } from "../api.js";
import EmptyState from "../components/EmptyState.jsx";
import ProjectForm from "../components/ProjectForm.jsx";
import TaskForm from "../components/TaskForm.jsx";
import TaskTable from "../components/TaskTable.jsx";
import { describeEnd, formatRange, fromApiDate, pomodoroShare, progressOf, projectStatusInfo } from "../projectUtils.js";
import { useTasks } from "../tasks/useTasks.js";
import { pad2 } from "../taskUtils.js";

export default function ProjectDetail({ projectId, onBack }) {
  const [project, setProject] = useState(null);
  const [error, setError] = useState("");
  const [editingProject, setEditingProject] = useState(false);
  // editingTask: null = closed, "new" = create (in this project), task object = edit
  const [editingTask, setEditingTask] = useState(null);
  const { tasks, projects, tags, loading, toggleDone, saveTask, deleteTask } = useTasks();

  // The project itself (name, dates, stats) comes from /api/projects/{id}.
  const reloadProject = useCallback(async () => {
    try {
      setProject(await projectsApi.get(projectId));
      setError("");
    } catch (err) {
      setError(err.status === 404 ? "This project doesn't exist anymore." : err.message);
    }
  }, [projectId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reloadProject(); }, [reloadProject]);

  if (error) {
    return (
      <section className="page">
        <div className="panel">
          <EmptyState title="Project unavailable" note={error} action={<button className="btn sm" onClick={onBack}>← Back to projects</button>} />
        </div>
      </section>
    );
  }
  if (!project) {
    return <section className="page"><span className="cap">Loading…</span></section>;
  }

  const own = tasks.filter((t) => t.projectId === projectId);
  const open = own.filter((t) => t.status !== "Completed" && t.status !== "Cancelled");
  const done = own.filter((t) => t.status === "Completed" || t.status === "Cancelled");
  const s = project.stats;
  const pct = progressOf(s);
  const status = projectStatusInfo(project.status);
  const start = fromApiDate(project.startDate);
  const end = fromApiDate(project.endDate);
  const dotCount = Math.min(s.estimatedPomodoros, 60); // keep the strip readable for big projects

  // Task changes also change the project's stats, so refresh both.
  async function handleToggle(task) {
    await toggleDone(task);
    reloadProject();
  }
  async function handleSaveTask(data) {
    await saveTask(editingTask === "new" ? null : editingTask, data);
    setEditingTask(null);
    reloadProject();
  }
  async function handleDeleteTask() {
    await deleteTask(editingTask);
    setEditingTask(null);
    reloadProject();
  }
  async function handleSaveProject(data) {
    setProject(await projectsApi.update(projectId, data));
    setEditingProject(false);
  }
  async function handleDeleteProject() {
    await projectsApi.remove(projectId);
    onBack();
  }

  return (
    <section className="page">
      <div className="row spread" style={{ marginBottom: 8 }}>
        <button className="linkbtn cap" onClick={onBack}>← Projects</button>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn ghost" onClick={() => setEditingProject(true)}>Edit</button>
          <button className="btn primary" onClick={() => setEditingTask("new")}>+ Add task</button>
        </div>
      </div>
      <h1 className="row" style={{ gap: 12, flexWrap: "wrap" }}>
        {project.name}
        <span className={`status ${status.css}`} style={{ fontSize: 11 }}><span className="dot"></span>{status.label}</span>
      </h1>
      <p className="lede">
        {project.description && <span style={{ display: "block" }}>{project.description}</span>}
        {/* dates on their own line, never split in the middle */}
        <span className="dim" style={{ display: "block", whiteSpace: "nowrap" }}>{formatRange(start, end)} · {describeEnd(end)}</span>
      </p>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-h">
          <span className="t">Progress · {s.completedTaskCount} / {s.taskCount} tasks done</span>
          <div className="right"><span className="cap">{pct}%</span></div>
        </div>
        <div className="panel-b">
          <div className="bar"><i style={{ width: `${pct}%` }} /></div>
          {dotCount > 0 && (
            <>
              <div className="row spread" style={{ marginTop: 20, marginBottom: 8 }}>
                <span className="cap">Pomodoros · {s.completedPomodoros} / {s.estimatedPomodoros}</span>
                <span className="cap">{pad2(open.length)} tasks open</span>
              </div>
              <div className="dotbar" style={{ flexWrap: "wrap", gap: 4 }}>
                {Array.from({ length: dotCount }).map((_, i) => (
                  <i key={i} className={i < Math.round(pomodoroShare(s) * dotCount) ? "on" : ""} style={{ width: 14, height: 14 }} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-h">
          <span className="t">Tasks · {open.length} open</span>
          <div className="right"><button className="btn sm" onClick={() => setEditingTask("new")}>+ Add task</button></div>
        </div>
        {loading ? (
          <EmptyState title="Loading…" />
        ) : own.length === 0 ? (
          <EmptyState title="No tasks in this project" note="Add one, or pick this project when editing a task." />
        ) : (
          <TaskTable tasks={[...open, ...done]} onToggle={handleToggle} onOpen={(t) => setEditingTask(t)} />
        )}
      </div>

      {editingProject && (
        <ProjectForm project={project} onSave={handleSaveProject} onDelete={handleDeleteProject} onClose={() => setEditingProject(false)} />
      )}
      {editingTask && (
        <TaskForm
          task={editingTask === "new" ? null : editingTask}
          defaults={{ projectId }}
          projects={projects}
          tags={tags}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
          onClose={() => setEditingTask(null)}
        />
      )}
    </section>
  );
}
