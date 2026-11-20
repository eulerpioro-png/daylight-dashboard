import { HABIT_COLORS } from "../constants.js";
import { esc, dateKey, addDays, keyToDate } from "../utils.js";
import { state } from "../store.js";
import { icon } from "../icons.js";
import { habitCreatedKey, habitStreak } from "../actions.js";
import { ui } from "../router.js";
import { emptyState } from "./shared.js";

export function viewHabits() {
  const today = dateKey();
  const days = [];
  for (let i = 27; i >= 0; i--) days.push(dateKey(addDays(new Date(), -i)));

  let listHTML;
  if (!state.habits.length) {
    listHTML = emptyState("No habits yet", "Create a habit and start building a streak today.", null, null, "habits");
  } else {
    listHTML = `<div class="habit-list">${state.habits.map((h) => {
      const createdKey = habitCreatedKey(h);
      const streak = habitStreak(h);
      
      const validDays = days.filter(
  (d) => d >= createdKey && d <= today
);

const doneCount = validDays.filter((d) => h.log[d]).length;

const pct = validDays.length
  ? Math.round((doneCount / validDays.length) * 100)
  : 0;

      const cells = days.map((d) => {
        const on = !!h.log[d];
        const disabled = d < createdKey;
        const label = keyToDate(d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
        return `<button type="button" class="hcell${on ? " on" : ""}"${disabled ? " disabled" : ""}
          data-action="toggle-habit-day" data-id="${h.id}" data-day="${d}"
          aria-label="${esc(`${h.name} on ${label}${on ? " — completed" : " — not completed"}`)}"
          aria-pressed="${on ? "true" : "false"}" title="${esc(label)}"></button>`;
      }).join("");

      return `
        <article class="card habit" data-id="${h.id}">
          <header class="habit-head">
            <div class="habit-title">
              <span class="habit-dot" style="background:${h.color}"></span>
              <span>${esc(h.name)}</span>
            </div>
            <div class="habit-actions">
              <span class="streak-pill${streak >= 3 ? " hot" : ""}">${streak} day streak</span>
              <button class="btn btn-sm" type="button" data-action="toggle-habit" data-id="${h.id}">
                ${h.log[today] ? "Undo today" : "Mark today"}
              </button>
              <button class="btn-icon danger" type="button" data-action="delete-habit" data-id="${h.id}" aria-label="Delete habit" title="Delete">${icon("trash")}</button>
            </div>
          </header>
          <div class="habit-grid" style="--habit-color:${h.color}">${cells}</div>
          <p class="habit-foot">
  Last 28 days · ${doneCount}/${validDays.length} possible days (${pct}%)
</p>
        </article>`;
    }).join("")}</div>`;
  }

  const swatches = HABIT_COLORS.map((c) =>
    `<button type="button" class="swatch${c === ui.habitColor ? " active" : ""}" data-action="pick-color" data-color="${c}" style="--sw:${c}" aria-label="Colour ${c}"></button>`
  ).join("");

  const doneToday = state.habits.filter((h) => h.log[today]).length;

  return `
    <div class="page-head">
      <div>
        <h1>Habits</h1>
        <p class="muted small">${state.habits.length ? `${doneToday} of ${state.habits.length} completed today` : "Build small routines, one day at a time"}</p>
      </div>
    </div>

    <form class="card habit-form" id="habit-form" autocomplete="off">
      <input class="input" id="habit-name" placeholder="New habit (e.g. Read 20 minutes)…" maxlength="80" aria-label="Habit name">
      <div class="swatches" role="group" aria-label="Habit colour">${swatches}</div>
      <button class="btn btn-primary" type="submit">${icon("plus")}Add habit</button>
    </form>
    ${listHTML}`;
}
