import { esc, dateKey, dayDiff, keyToDate } from "../utils.js";
import { icon } from "../icons.js";

export function dueInfo(task) {
  if (!task.due) return null;
  const diff = dayDiff(task.due, dateKey());
  let label;
  if (diff === 0) label = "Today";
  else if (diff === 1) label = "Tomorrow";
  else if (diff === -1) label = "Yesterday";
  else label = keyToDate(task.due).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  let cls = "";
  if (!task.done) {
    if (diff < 0) cls = "overdue";
    else if (diff === 0) cls = "today";
  }
  return { label, cls };
}

export function emptyState(title, sub, actionAttr, actionLabel, iconName) {
  return `
    <div class="empty card">
      ${iconName ? `<div style="color:var(--faint);margin-bottom:12px;display:flex;justify-content:center">${icon(iconName)}</div>` : ""}
      <h3>${esc(title)}</h3>
      <p>${esc(sub)}</p>
      ${actionAttr ? `<button class="btn btn-primary" ${actionAttr}>${icon("plus")}${esc(actionLabel)}</button>` : ""}
    </div>`;
}

export function barChart(values, labels, unit) {
  const max = Math.max(1, ...values);
  let html = '<div class="bars" role="img" aria-label="Bar chart">';
  for (let i = 0; i < values.length; i++) {
    const pct = (values[i] / max) * 100;
    html += `
      <div class="bar-col">
        <div class="bar-track"><div class="bar-fill" style="height:${pct.toFixed(1)}%" title="${values[i]} ${esc(unit)}"></div></div>
        <span class="bar-label">${esc(labels[i])}</span>
      </div>`;
  }
  html += "</div>";
  return html;
}

export function progressRow(label, value, total, color) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return `
    <div class="progress-row">
      <div class="progress-head"><span>${esc(label)}</span><span>${value}/${total} · ${pct}%</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%;--bar-color:${color || "var(--accent)"}"></div></div>
    </div>`;
}

export function taskRow(t) {
  const due = dueInfo(t);
  return `
    <article class="task${t.done ? " done" : ""}" data-id="${t.id}">
      <button class="check${t.done ? " on" : ""}" type="button" data-action="toggle-task" data-id="${t.id}"
        aria-label="${t.done ? "Mark as not done" : "Mark as done"}" aria-pressed="${t.done ? "true" : "false"}">
        ${icon("check")}
      </button>
      <div class="task-main">
        <p class="task-title">${esc(t.title)}</p>
        ${t.notes ? `<p class="task-notes">${esc(t.notes)}</p>` : ""}
        <div class="task-meta">
          <span class="badge ${t.priority}">${esc(t.priority)}</span>
          ${due ? `<span class="due ${due.cls}">${esc(due.label)}</span>` : ""}
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-icon" type="button" data-action="edit-task" data-id="${t.id}" aria-label="Edit task" title="Edit">${icon("edit")}</button>
        <button class="btn-icon danger" type="button" data-action="delete-task" data-id="${t.id}" aria-label="Delete task" title="Delete">${icon("trash")}</button>
      </div>
    </article>`;
}
