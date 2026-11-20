import { esc, timeAgo } from "../utils.js";
import { state } from "../store.js";
import { icon } from "../icons.js";
import { emptyState } from "./shared.js";

function noteCard(n) {
  return `
    <article class="card note" data-action="open-note" data-id="${n.id}" tabindex="0" role="button" aria-label="Open note ${esc(n.title || "Untitled")}">
      <h3>${esc(n.title || "Untitled")}</h3>
      <p>${esc((n.body || "").slice(0, 180))}${n.body && n.body.length > 180 ? "…" : ""}</p>
      <footer>
        <span>${esc(timeAgo(n.updatedAt))}</span>
        <button class="btn-icon danger" type="button" data-action="delete-note" data-id="${n.id}" aria-label="Delete note" title="Delete">${icon("trash")}</button>
      </footer>
    </article>`;
}

export function viewNotes() {
  const notes = state.notes.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  return `
    <div class="page-head">
      <div>
        <h1>Notes</h1>
        <p class="muted small">${notes.length} note${notes.length === 1 ? "" : "s"}</p>
      </div>
      <button class="btn btn-primary" type="button" data-action="new-note">${icon("plus")}New note</button>
    </div>
    ${notes.length
      ? `<div class="notes-grid">${notes.map(noteCard).join("")}</div>`
      : emptyState("No notes yet", "Capture an idea, a link, or a reminder.", 'data-action="new-note"', "Create your first note", "notes")}`;
}
