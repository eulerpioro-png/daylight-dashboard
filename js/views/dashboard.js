import { esc, dateKey, keyToDate, last7Keys, greeting, hexToRgb } from "../utils.js";
import { state } from "../store.js";
import { icon } from "../icons.js";
import { focusMinutesOn, sessionsOn, habitStreak } from "../actions.js";
import { clockString } from "../clock.js";
import { dueInfo, emptyState, barChart } from "./shared.js";

function widget(title, body, nav, navLabel) {
  return `
    <section class="card widget">
      <header class="widget-head">
        <h2>${esc(title)}</h2>
        ${nav ? `<button class="btn btn-ghost btn-sm" type="button" data-nav="${nav}">${esc(navLabel)}</button>` : ""}
      </header>
      <div class="widget-body">${body}</div>
    </section>`;
}

export function viewDashboard() {
  const today = dateKey();
  const s = state.settings;
  const openTasks = state.tasks.filter((t) => !t.done);
  const dueToday = openTasks.filter((t) => t.due && t.due <= today);
  const focusList = (dueToday.length ? dueToday : openTasks).slice(0, 5);

  const habitsDone = state.habits.filter((h) => h.log[today]).length;
  const todayFocus = focusMinutesOn(today);
  const todaySessions = sessionsOn(today).length;

  const summaryBits = [`${openTasks.length} open task${openTasks.length === 1 ? "" : "s"}`];
  if (dueToday.length) summaryBits.push(`${dueToday.length} due today`);
  if (state.habits.length) summaryBits.push(`${habitsDone} of ${state.habits.length} habits done`);
  if (todayFocus) summaryBits.push(`${todayFocus} min focused`);

  let html = `
    <section class="hero">
      <div class="hero-main">
        <p class="hero-greet" id="hero-greet">${esc(greeting() + (s.userName ? `, ${s.userName}` : ""))}</p>
        <p class="hero-date" id="hero-date">${esc(new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }))}</p>
        <p class="hero-sub">${esc(summaryBits.join(" · "))}</p>
      </div>
      <div class="hero-clock" id="hero-time" aria-hidden="true">${esc(clockString())}</div>
    </section>`;

  const widgets = [];

  if (s.widgets.tasks) {
    let body;
    if (!state.tasks.length) {
      body = '<p class="mini-empty">No tasks yet. Add one to get started.</p>';
    } else if (!focusList.length) {
      body = '<p class="mini-empty">All caught up — nothing pending. 🎉</p>';
    } else {
      body = focusList.map((t) => {
        const due = dueInfo(t);
        return `
          <div class="mini-row">
            <button class="check${t.done ? " on" : ""}" type="button" data-action="toggle-task" data-id="${t.id}" aria-label="Toggle task">${icon("check")}</button>
            <span class="mini-title${t.done ? " done" : ""}">${esc(t.title)}</span>
            ${due ? `<span class="due ${due.cls}">${esc(due.label)}</span>` : ""}
          </div>`;
      }).join("");
    }
    widgets.push(widget("Today's tasks", body, "tasks", "View all"));
  }

  if (s.widgets.habits) {
    let body;
    if (!state.habits.length) {
      body = '<p class="mini-empty">No habits yet — build your first streak.</p>';
    } else {
      body = state.habits.slice(0, 5).map((h) => {
        const on = !!h.log[today];
        const rgb = hexToRgb(h.color);
        return `
          <div class="mini-row">
            <button class="check${on ? " on" : ""}" type="button" data-action="toggle-habit" data-id="${h.id}"
              style="--accent:${h.color};--accent-rgb:${rgb.r},${rgb.g},${rgb.b}"
              aria-label="Toggle ${esc(h.name)}">${icon("check")}</button>
            <span class="mini-title">${esc(h.name)}</span>
            <span class="mini-streak">${habitStreak(h)}d</span>
          </div>`;
      }).join("");
    }
    widgets.push(widget("Habits today", body, "habits", state.habits.length ? `${habitsDone}/${state.habits.length}` : "Open"));
  }

  if (s.widgets.focus) {
    const keys = last7Keys();
    const values = keys.map(focusMinutesOn);
    const labels = keys.map((k) => keyToDate(k).toLocaleDateString(undefined, { weekday: "narrow" }));
    const totalAllTime = state.sessions.reduce((a, x) => a + x.minutes, 0);
    const body = `
      <div style="display:flex;align-items:baseline;gap:10px">
        <span class="big-num">${todayFocus}<small>min today</small></span>
      </div>
      <p class="muted small" style="margin-top:6px">${todaySessions} session${todaySessions === 1 ? "" : "s"} · ${totalAllTime} min all time</p>
      ${barChart(values, labels, "min")}
      <div class="widget-foot"><button class="btn btn-primary btn-sm" type="button" data-nav="focus">${icon("focus")}Open timer</button></div>`;
    widgets.push(widget("Focus", body));
  }

  if (s.widgets.quicknote) {
    const body = `
      <textarea class="textarea" id="quick-note" rows="4" placeholder="Jot down a thought, an idea, a link…"></textarea>
      <div class="widget-foot" style="display:flex;justify-content:space-between;align-items:center;gap:10px">
        <span class="muted small">${state.notes.length} saved note${state.notes.length === 1 ? "" : "s"}</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-sm" type="button" data-nav="notes">View notes</button>
          <button class="btn btn-primary btn-sm" type="button" data-action="quick-note-save">Save</button>
        </div>
      </div>`;
    widgets.push(widget("Quick note", body));
  }

  if (s.widgets.stats) {
    const keys = last7Keys();
    const doneValues = keys.map((k) => state.tasks.filter((t) => t.done && t.completedAt && dateKey(new Date(t.completedAt)) === k).length);
    const labels = keys.map((k) => keyToDate(k).toLocaleDateString(undefined, { weekday: "narrow" }));
    const totalDone = state.tasks.filter((t) => t.done).length;
    const rate = state.tasks.length ? Math.round((totalDone / state.tasks.length) * 100) : 0;

    const body = `
      <div style="display:flex;gap:22px;flex-wrap:wrap">
        <div><span class="big-num">${rate}<small>%</small></span><p class="muted small">tasks completed</p></div>
        <div><span class="big-num">${doneValues.reduce((a, b) => a + b, 0)}<small>this week</small></span><p class="muted small">tasks done</p></div>
      </div>
      ${barChart(doneValues, labels, "tasks")}`;
    widgets.push(widget("Weekly progress", body, "stats", "Details"));
  }

  if (!widgets.length) {
    html += `<div style="margin-top:18px">${emptyState("Your dashboard is empty", "Turn some widgets back on in Settings to see your data here.", 'data-nav="settings"', "Open settings")}</div>`;
  } else {
    html += `<div class="widget-grid">${widgets.join("")}</div>`;
  }

  return html;
}
