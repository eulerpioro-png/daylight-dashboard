import { PRIORITY_RANK } from "../constants.js";
import { state } from "../store.js";
import { icon } from "../icons.js";
import { ui } from "../router.js";
import { emptyState, taskRow } from "./shared.js";

export function viewTasks() {
  const { taskFilter: filter, taskSort: sort } = ui;

  let list = state.tasks.slice();
  if (filter === "active") list = list.filter((t) => !t.done);
  if (filter === "done") list = list.filter((t) => t.done);

  list.sort((a, b) => {
    if (sort === "due") {
      if (!a.due && !b.due) return (b.createdAt || 0) - (a.createdAt || 0);
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    }
    if (sort === "priority") {
      const d = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (d !== 0) return d;
      return (a.due || "9999-99-99").localeCompare(b.due || "9999-99-99");
    }
    if (sort === "title") {
      return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
    }
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  if (filter === "all" && sort !== "title") {
    list = list.filter((t) => !t.done).concat(list.filter((t) => t.done));
  }

  const activeCount = state.tasks.filter((t) => !t.done).length;
  const doneCount = state.tasks.length - activeCount;

  let body;
  if (!state.tasks.length) {
    body = emptyState("No tasks yet", "Add your first task using the field above.", null, null, "tasks");
  } else if (!list.length) {
    body = emptyState(
      filter === "active" ? "Nothing pending" : "Nothing completed yet",
      filter === "active" ? "You're all caught up. Enjoy the calm." : "Finish a task and it will show up here.",
      null, null
    );
  } else {
    body = `<div class="task-list">${list.map(taskRow).join("")}</div>`;
  }

  return `
    <div class="page-head">
      <div>
        <h1>Tasks</h1>
        <p class="muted small">${activeCount} active · ${doneCount} completed</p>
      </div>
      <button class="btn btn-primary" type="button" data-action="new-task">${icon("plus")}New task</button>
    </div>

    <form class="card task-form" id="task-form" autocomplete="off">
      <input class="input" id="task-title" name="title" placeholder="Add a task…" maxlength="200" aria-label="Task title">
      <select class="select" id="task-priority" aria-label="Priority">
        <option value="low">Low</option>
        <option value="medium" selected>Medium</option>
        <option value="high">High</option>
      </select>
      <input class="input" type="date" id="task-due" aria-label="Due date">
      <button class="btn btn-primary" type="submit">${icon("plus")}Add</button>
    </form>

    <div class="toolbar">
      <div class="segmented" role="group" aria-label="Filter tasks">
        <button type="button" data-filter="all" class="${filter === "all" ? "active" : ""}">All</button>
        <button type="button" data-filter="active" class="${filter === "active" ? "active" : ""}">Active</button>
        <button type="button" data-filter="done" class="${filter === "done" ? "active" : ""}">Done</button>
      </div>
      <select class="select" id="task-sort" aria-label="Sort tasks">
        <option value="created"${sort === "created" ? " selected" : ""}>Newest first</option>
        <option value="due"${sort === "due" ? " selected" : ""}>By due date</option>
        <option value="priority"${sort === "priority" ? " selected" : ""}>By priority</option>
        <option value="title"${sort === "title" ? " selected" : ""}>Alphabetical</option>
      </select>
    </div>
    ${body}`;
}
