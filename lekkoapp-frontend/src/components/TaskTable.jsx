import { describeDue, pad2, parseUtc, priorityInfo, statusInfo } from "../taskUtils.js";
import TagChip from "./TagChip.jsx";

// The task table used on the Tasks screen and on a project's page.
//   tasks       – task objects from the API
//   projectName – (id) => name, for the Project column (omit to hide the column)
//   onToggle    – (task) => …   checkbox clicked
//   onOpen      – (task) => …   row clicked (edit)
export default function TaskTable({ tasks, projectName, onToggle, onOpen }) {
  const showProject = Boolean(projectName);
  return (
    <table className="table">
      <thead>
        <tr>
          <th style={{ width: 36 }}></th>
          <th style={{ width: 44 }}>#</th>
          <th>Title</th>
          {showProject && <th style={{ width: 150 }}>Project</th>}
          <th style={{ width: 150 }}>Pomodoros</th>
          <th style={{ width: 100 }}>Due</th>
          <th style={{ width: 100 }}>Priority</th>
          <th style={{ width: 130 }}>Status</th>
          <th style={{ width: 36 }}></th>
        </tr>
      </thead>
      <tbody>
        {tasks.map((t) => (
          <TaskTableRow
            key={t.id}
            task={t}
            showProject={showProject}
            project={showProject ? projectName(t.projectId) : null}
            onToggle={() => onToggle(t)}
            onOpen={() => onOpen(t)}
          />
        ))}
      </tbody>
    </table>
  );
}

const MAX_INLINE_TAGS = 2;

function InlineTags({ tags }) {
  if (tags.length === 0) return null;
  const shown = tags.slice(0, MAX_INLINE_TAGS);
  const hidden = tags.slice(MAX_INLINE_TAGS);
  return (
    <>
      {/* when space is tight these get cut off first, before the title does */}
      <span className="title-tags" title={tags.map((t) => t.name).join(", ")}>
        {shown.map((t) => (
          <span key={t.id} className="mini-tag">
            <TagChip tag={t} />
          </span>
        ))}
      </span>
      {hidden.length > 0 && (
        <span className="tag-chip more" title={hidden.map((t) => t.name).join(", ")}>+{hidden.length}</span>
      )}
    </>
  );
}

function TaskTableRow({ task, project, showProject, onToggle, onOpen }) {
  const done = task.status === "Completed";
  const due = describeDue(parseUtc(task.dueDate), done);
  const status = statusInfo(task.status);
  const priority = priorityInfo(task.priority);

  return (
    <tr onClick={onOpen} style={{ cursor: "pointer" }}>
      <td onClick={(e) => e.stopPropagation()}>
        <span className={`checkbox ${done ? "on" : ""}`} onClick={onToggle} title={done ? "Mark as not done" : "Mark as done"}></span>
      </td>
      <td className="num">{pad2(task.taskNumber)}</td>
      <td className="title">
        {/* One line, always: title (cut with … when long), repeat marker, up to 2 tags, "+N" for the rest. */}
        <div className="title-line">
          <span className="title-text" title={task.title} style={done ? { color: "var(--fg-3)", textDecoration: "line-through" } : undefined}>
            {task.title}
          </span>
          {task.recurrence !== "None" && <span className="cap dim" style={{ flex: "none" }}>↻ {task.recurrence}</span>}
          <InlineTags tags={task.tags ?? []} />
        </div>
      </td>
      {showProject && (
        <td className="project-cell">
          {project ? (
            <span className="tag project-tag" title={project}>
              <span className="tag-text">{project}</span>
            </span>
          ) : (
            <span className="dim">—</span>
          )}
        </td>
      )}
      <td>
        <div className="row" style={{ gap: 8 }}>
          <div className="dotbar">
            {Array.from({ length: Math.min(task.estimatedPomodoros, 8) }).map((_, i) => (
              <i key={i} className={i < task.completedPomodoros ? "on" : ""} />
            ))}
          </div>
          <span className="num">{task.completedPomodoros}/{task.estimatedPomodoros}</span>
        </div>
      </td>
      <td className="num" style={due.overdue ? { color: "var(--bad)" } : undefined}>{due.text}</td>
      <td><span className={`priority ${priority.css}`}>● {priority.label}</span></td>
      <td>
        <span className={`status ${status.css}`}><span className="dot"></span>{status.label}</span>
      </td>
      <td><button className="iconbtn" title="Edit">⋯</button></td>
    </tr>
  );
}
