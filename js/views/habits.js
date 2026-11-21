
import { HABIT_COLORS } from "../constants.js";
import { esc, dateKey, keyToDate } from "../utils.js";
import { state } from "../store.js";
import { icon } from "../icons.js";
import { habitCreatedKey, habitStreak } from "../actions.js";
import { ui } from "../router.js";
import { emptyState } from "./shared.js";

export function viewHabits() {
  const today = dateKey();
  const monthKey = ui.habitMonth || today.slice(0, 7);
  const [year, month] = monthKey.split("-").map(Number);

  const monthDate = new Date(year, month - 1, 1);
  const monthName = monthDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  const firstWeekday = (monthDate.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month, 0).getDate();
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  const calendarDays = [];

  for (let i = 0; i < totalCells; i++) {
    const dayNumber = i - firstWeekday + 1;

    if (dayNumber < 1 || dayNumber > daysInMonth) {
      calendarDays.push(null);
      continue;
    }

    const dayDate = new Date(year, month - 1, dayNumber);
    calendarDays.push(dateKey(dayDate));
  }

  let listHTML;

  if (!state.habits.length) {
    listHTML = emptyState(
      "No habits yet",
      "Create a habit and start building a streak today.",
      null,
      null,
      "habits"
    );
  } else {
    listHTML = `<div class="habit-list">${state.habits.map((h) => {
      const createdKey = habitCreatedKey(h);
      const streak = habitStreak(h);

      const validDays = calendarDays.filter(
        (d) => typeof d === "string" && d >= createdKey && d <= today
      );

      const doneCount = validDays.filter((d) => h.log[d]).length;
      const pct = validDays.length
        ? Math.round((doneCount / validDays.length) * 100)
        : 0;

      const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        .map((d) => `<span class="hweekday">${d}</span>`)
        .join("");

      const cells = calendarDays.map((d) => {
        if (d === null) {
        return '<span class="hcell-empty"></span>';
        }

        const on = !!h.log[d];
        const disabled = d < createdKey || d > today;
        const isToday = d === today;
        const missed = !on && !disabled && !isToday;

        const label = keyToDate(d).toLocaleDateString(undefined, {
          month: "long",
          day: "numeric"
        });

        return `<button
          type="button"
          class="hcell${on ? " on" : ""}${missed ? " missed" : ""}${isToday ? " today" : ""}"
          ${disabled ? "disabled" : ""}
          data-action="toggle-habit-day"
          data-id="${esc(h.id)}"
          data-day="${d}"
          aria-label="${esc(`${h.name}, ${label}${on ? " — completed" : " — not completed"}`)}"
          aria-pressed="${on ? "true" : "false"}"
          title="${esc(label)}">${Number(d.slice(-2))}</button>`;
      }).join("");

      return `
        <article class="card habit" data-id="${esc(h.id)}">
          <header class="habit-head">
            <div class="habit-title">
              <span class="habit-dot" style="background:${h.color}"></span>
              <span>${esc(h.name)}</span>
            </div>
            <div class="habit-actions">
              <span class="streak-pill${streak >= 3 ? " hot" : ""}">
                ${streak} day streak
              </span>
              <button class="btn btn-sm" type="button"
                data-action="toggle-habit" data-id="${esc(h.id)}">
                ${h.log[today] ? "Undo today" : "Mark today"}
              </button>
              <button class="btn-icon danger" type="button"
                data-action="delete-habit" data-id="${esc(h.id)}"
                aria-label="Delete habit" title="Delete">
                ${icon("trash")}
              </button>
            </div>
          </header>

          <div class="habit-calendar" style="--habit-color:${h.color}">
            ${weekdays}
            ${cells}
          </div>

          <p class="habit-foot">
            ${doneCount}/${validDays.length} completed this month · ${pct}%
          </p>
        </article>`;
    }).join("")}</div>`;
  }

  const swatches = HABIT_COLORS.map((c) =>
    `<button type="button"
      class="swatch${c === ui.habitColor ? " active" : ""}"
      data-action="pick-color"
      data-color="${c}"
      style="--sw:${c}"
      aria-label="Colour ${c}"></button>`
  ).join("");

  const doneToday = state.habits.filter((h) => h.log[today]).length;

  const isCurrentMonth = monthKey === today.slice(0, 7);

  return `
    <div class="page-head">
      <div>
        <h1>Habits</h1>
        <p class="muted small">
          ${state.habits.length
            ? `${doneToday} of ${state.habits.length} completed today`
            : "Build small routines, one day at a time"}
        </p>
      </div>
    </div>

    <form class="card habit-form" id="habit-form" autocomplete="off">
      <input class="input" id="habit-name"
        placeholder="New habit (e.g. Read 20 minutes)…"
        maxlength="80" aria-label="Habit name">
      <div class="swatches" role="group" aria-label="Habit colour">
        ${swatches}
      </div>
      <button class="btn btn-primary" type="submit">
        ${icon("plus")}Add habit
      </button>
    </form>

    <div class="habit-month-nav">
      <button class="btn-icon" type="button"
        data-action="change-habit-month" data-offset="-1"
        aria-label="Previous month">
        ${icon("chevron-left")}
      </button>
      <h2>${esc(monthName)}</h2>
      <button class="btn-icon" type="button"
        data-action="change-habit-month" data-offset="1"
        aria-label="Next month" ${isCurrentMonth ? "disabled" : ""}>
        ${icon("chevron-right")}
      </button>
    </div>

    ${listHTML}`;
}
