import { useCallback, useEffect, useState } from "react";
import { projects as projectsApi, tags as tagsApi, tasks as tasksApi } from "../api.js";
import { toRequest } from "../taskUtils.js";

// Everything a screen needs to show and edit tasks:
//   const { tasks, projects, tags, loading, error, reload, toggleDone, saveTask, deleteTask } = useTasks();
// Used by the Tasks screen and the project page, so both behave the same.
export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      const [t, p, g] = await Promise.all([tasksApi.list(), projectsApi.list(), tagsApi.list()]);
      setTasks(t);
      setProjects(p);
      setTags(g);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load once when the screen opens. (State is set after the await, which is fine.)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { reload(); }, [reload]);

  async function toggleDone(task) {
    const status = task.status === "Completed" ? "NotStarted" : "Completed";
    // Optimistic update: flip it on screen right away, then tell the API.
    setTasks((all) => all.map((t) => (t.id === task.id ? { ...t, status } : t)));
    try {
      await tasksApi.update(task.id, toRequest({ ...task, status }));
    } catch (err) {
      alert(`Could not update task: ${err.message}`);
    }
    reload(); // completing a recurring task creates the next one on the server
  }

  // existing = null for a new task
  async function saveTask(existing, data) {
    if (existing) await tasksApi.update(existing.id, data);
    else await tasksApi.create(data);
    await reload();
  }

  async function deleteTask(task) {
    await tasksApi.remove(task.id);
    await reload();
  }

  const projectName = (id) => projects.find((p) => p.id === id)?.name;

  return { tasks, projects, tags, projectName, loading, error, reload, toggleDone, saveTask, deleteTask };
}
