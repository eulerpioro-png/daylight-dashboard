import { dateKey, keyToDate, last7Keys } from "../utils.js";
import { state } from "../store.js";
import { focusMinutesOn, habitStreak, habitCreatedKey, habitMaxStreak } from "../actions.js";
import { barChart, progressRow } from "./shared.js";

export function viewStats() {
  const today = dateKey();
  const keys = last7Keys();
  const labels = keys.map((k) => keyToDate(k).toLocaleDateString(undefined, { weekday: "narrow" }));

  const totalTasks = state.tasks.length;
  const doneTasks = state.tasks.filter((t) => t.done).length;
  const activeTasks = totalTasks - doneTasks;
  const overdue = state.tasks.filter((t) => !t.done && t.due && t.due < today).length;
  const rate = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const doneByDay = keys.map((k) => state.tasks.filter((t) => t.done && t.completedAt && dateKey(new Date(t.completedAt)) === k).length);
  const weekDone = doneByDay.reduce((a, b) => a + b, 0);

  const focusByDay = keys.map(focusMinutesOn);
  const weekFocus = focusByDay.reduce((a, b) => a + b, 0);
  const totalFocus = state.sessions.reduce((a, s) => a + s.minutes, 0);
  const todayFocus = focusMinutesOn(today);

const habitRows = state.habits.map((h) => {
  const validDays = keys.filter(
    (k) => k >= habitCreatedKey(h) && k <= today
  );

  return {
    name: h.name,
    done: validDays.filter((k) => h.log[k]).length,
    total: validDays.length,
    color: h.color
  };
});

const habitDoneToday = state.habits.filter(
  (h) => h.log[today]
).length;

const bestStreak = state.habits.reduce(
  (max, h) => Math.max(max, habitMaxStreak(h)),
  0
);

  const habitHTML = !state.habits.length
    ? '<p class="muted small">No habits tracked yet.</p>'
    : habitRows.map((r) =>
    progressRow(r.name, r.done, r.total || 1, r.color)
  ).join("");

  return `
    <div class="page-head">
      <div>
        <h1>Statistics</h1>
        <p class="muted small">A snapshot of your last seven days</p>
      </div>
    </div>

    <div class="stats-grid">
      <section class="card">
        <h2 class="card-title">Tasks</h2>
        <div class="stat-tiles">
          <div class="stat-tile"><strong>${totalTasks}</strong><span>total</span></div>
          <div class="stat-tile"><strong>${doneTasks}</strong><span>completed</span></div>
          <div class="stat-tile"><strong>${activeTasks}</strong><span>active</span></div>
          <div class="stat-tile"><strong>${overdue}</strong><span>overdue</span></div>
        </div>
        <div style="margin-top:18px">${progressRow("Overall completion", doneTasks, totalTasks || 1)}</div>
      </section>

      <section class="card">
        <h2 class="card-title">Tasks completed — last 7 days</h2>
        ${barChart(doneByDay, labels, "tasks")}
        <p class="muted small" style="margin-top:10px">${weekDone} completed this week · ${rate}% overall completion rate</p>
      </section>

      <section class="card">
        <h2 class="card-title">Focus time</h2>
        <div class="stat-tiles">
          <div class="stat-tile"><strong>${todayFocus}</strong><span>min today</span></div>
          <div class="stat-tile"><strong>${weekFocus}</strong><span>min this week</span></div>
          <div class="stat-tile"><strong>${totalFocus}</strong><span>min all time</span></div>
        </div>
        <div style="margin-top:18px">${barChart(focusByDay, labels, "min")}</div>
      </section>

      <section class="card">
        <h2 class="card-title">Habits</h2>
        <div class="stat-tiles" style="margin-bottom:18px">
          <div class="stat-tile"><strong>${habitDoneToday}/${state.habits.length}</strong><span>done today</span></div>
          <div class="stat-tile"><strong>${bestStreak}</strong><span>best streak</span></div>
        </div>
        ${habitHTML}
      </section>
    </div>`;
}
