import { MODE_LABELS } from "../constants.js";
import { esc, dateKey, keyToDate, last7Keys, fmtMs } from "../utils.js";
import { state } from "../store.js";
import { icon } from "../icons.js";
import { timer } from "../timer.js";
import { focusMinutesOn, sessionsOn } from "../actions.js";
import { barChart } from "./shared.js";

export function viewFocus() {
  const p = state.settings.pomodoro;
  const today = dateKey();
  const todaySessions = sessionsOn(today);
  const todayMinutes = focusMinutesOn(today);
  const totalMinutes = state.sessions.reduce((a, s) => a + s.minutes, 0);

  const recent = state.sessions.slice().sort((a, b) => b.at - a.at).slice(0, 6);
  const recentHTML = recent.length
    ? recent.map((s) => {
        const d = new Date(s.at);
        const label = s.date === today
          ? d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
          : keyToDate(s.date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
        return `<div class="session-row"><span class="muted">${esc(label)}</span><strong>${s.minutes} min</strong></div>`;
      }).join("")
    : '<p class="muted small" style="padding:6px 0">No sessions logged yet. Start the timer to record your first one.</p>';

  const keys = last7Keys();
  const values = keys.map(focusMinutesOn);
  const labels = keys.map((k) => keyToDate(k).toLocaleDateString(undefined, { weekday: "narrow" }));

  return `
    <div class="page-head">
      <div>
        <h1>Focus</h1>
        <p class="muted small">Pomodoro timer and session history</p>
      </div>
    </div>

    <div class="focus-wrap">
      <section class="card focus-card">
        <div class="segmented" id="mode-switch" role="group" aria-label="Timer mode">
          <button type="button" data-action="set-mode" data-mode="focus">Focus</button>
          <button type="button" data-action="set-mode" data-mode="short">Short break</button>
          <button type="button" data-action="set-mode" data-mode="long">Long break</button>
        </div>

        <div class="ring">
          <svg viewBox="0 0 240 240" aria-hidden="true">
            <circle class="ring-bg" cx="120" cy="120" r="104"></circle>
            <circle class="ring-fg" id="ring-fg" cx="120" cy="120" r="104"></circle>
          </svg>
          <div class="ring-label">
            <span class="ring-time" id="timer-time" role="timer" aria-live="off">${fmtMs(timer.remaining)}</span>
            <span class="ring-mode" id="timer-mode">${MODE_LABELS[timer.mode]}</span>
          </div>
        </div>

        <div class="timer-controls">
          <button class="btn btn-primary btn-lg" type="button" id="timer-toggle" data-action="timer-toggle">${icon("play")}Start</button>
          <button class="btn btn-lg" type="button" data-action="timer-reset">${icon("reset")}Reset</button>
          <button class="btn btn-lg" type="button" data-action="timer-skip">${icon("skip")}Skip</button>
        </div>
        <p class="muted small" id="timer-hint">Session 1 of ${p.longEvery}</p>
      </section>

      <div class="focus-side">
        <section class="card">
          <h2 class="card-title">Timer settings</h2>
          <div class="grid-2">
            <label class="field"><span>Focus (min)</span>
              <input class="input" type="number" min="1" max="180" data-pomo="focus" value="${p.focus}"></label>
            <label class="field"><span>Short break (min)</span>
              <input class="input" type="number" min="1" max="60" data-pomo="short" value="${p.short}"></label>
            <label class="field"><span>Long break (min)</span>
              <input class="input" type="number" min="1" max="120" data-pomo="long" value="${p.long}"></label>
            <label class="field"><span>Sessions per long break</span>
              <input class="input" type="number" min="1" max="12" data-pomo="longEvery" value="${p.longEvery}"></label>
          </div>
          <label class="switch-row" style="border-bottom:0;padding-bottom:0">
            <span class="switch-label">Sound when a session ends</span>
            <span class="switch"><input type="checkbox" data-pomo-sound${p.sound ? " checked" : ""}><span class="track"></span></span>
          </label>
        </section>

        <section class="card">
          <h2 class="card-title">Today</h2>
          <div class="stat-tiles">
            <div class="stat-tile"><strong>${todayMinutes}</strong><span>minutes focused</span></div>
            <div class="stat-tile"><strong>${todaySessions.length}</strong><span>sessions</span></div>
            <div class="stat-tile"><strong>${totalMinutes}</strong><span>minutes all time</span></div>
          </div>
          <div style="margin-top:18px">
            <h2 class="card-title" style="margin-bottom:6px">Last 7 days</h2>
            ${barChart(values, labels, "min")}
          </div>
        </section>

        <section class="card">
          <h2 class="card-title">Recent sessions</h2>
          ${recentHTML}
        </section>
      </div>
    </div>`;
}
