import { APP_NAME, DEFAULT_SETTINGS, MODE_LABELS, RING_CIRCUMFERENCE } from "./constants.js";
import { $, $$, clamp, dateKey, fmtMs, uid } from "./utils.js";
import { state, saveState } from "./store.js";
import { icon } from "./icons.js";
import { toast } from "./ui.js";
import { playChime } from "./audio.js";
import { ui, renderView } from "./router.js";

export const timer = {
  mode: "focus",
  running: false,
  started: false,
  remaining: DEFAULT_SETTINGS.pomodoro.focus * 60000,
  endsAt: 0,
  handle: null,
  cycle: 0
};

export function modeDuration(mode) {
  const p = state.settings.pomodoro;
  const mins = mode === "short" ? p.short : mode === "long" ? p.long : p.focus;
  return Math.max(1, mins) * 60000;
}

function stopTicking() {
  if (timer.handle) {
    clearInterval(timer.handle);
    timer.handle = null;
  }
}

export function setTimerMode(mode) {
  if (MODE_LABELS[mode] === undefined) mode = "focus";
  stopTicking();
  timer.mode = mode;
  timer.running = false;
  timer.started = false;
  timer.remaining = modeDuration(mode);
  updateTimerUI();
}

export function startTimer() {
  if (timer.running) return;
  if (timer.remaining <= 0) timer.remaining = modeDuration(timer.mode);
  timer.running = true;
  timer.started = true;
  timer.endsAt = Date.now() + timer.remaining;
  stopTicking();
  timer.handle = setInterval(tickTimer, 200);
  updateTimerUI();
}

export function pauseTimer() {
  if (!timer.running) return;
  timer.remaining = Math.max(0, timer.endsAt - Date.now());
  stopTicking();
  timer.running = false;
  updateTimerUI();
}

export function resetTimer() {
  stopTicking();
  timer.running = false;
  timer.started = false;
  timer.remaining = modeDuration(timer.mode);
  updateTimerUI();
}

export function skipTimer() {
  const wasFocus = timer.mode === "focus";
  stopTicking();
  timer.running = false;
  timer.started = false;
  if (wasFocus) {
    setTimerMode(timer.cycle > 0 && timer.cycle % state.settings.pomodoro.longEvery === 0 ? "long" : "short");
  } else {
    setTimerMode("focus");
  }
  if (ui.route === "focus") renderView(false);
}

export function tickTimer() {
  timer.remaining = Math.max(0, timer.endsAt - Date.now());
  if (timer.remaining <= 0) {
    completeTimer();
  } else {
    updateTimerUI();
  }
}

function completeTimer() {
  stopTicking();
  timer.running = false;
  timer.started = false;

  const finished = timer.mode;
  if (finished === "focus") {
    state.sessions.push({
      id: uid(),
      at: Date.now(),
      date: dateKey(),
      minutes: state.settings.pomodoro.focus
    });
    if (state.sessions.length > 800) state.sessions = state.sessions.slice(-800);
    timer.cycle += 1;
    saveState();
    const nextMode = (timer.cycle % state.settings.pomodoro.longEvery === 0) ? "long" : "short";
    setTimerMode(nextMode);
    toast("Focus session complete — time for a break.", "success");
  } else {
    setTimerMode("focus");
    toast("Break over — ready to focus?", "info");
  }

  playChime();
  if (ui.route === "focus") {
    renderView(false);
  } else {
    updateTimerUI();
  }
}

export function updateTimerUI() {
  const timeEl = $("#timer-time");
  if (timeEl) {
    timeEl.textContent = fmtMs(timer.remaining);
    const total = modeDuration(timer.mode);
    const progress = total > 0 ? 1 - (timer.remaining / total) : 0;
    const ring = $("#ring-fg");
    if (ring) ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - clamp(progress, 0, 1)));

    const modeEl = $("#timer-mode");
    if (modeEl) modeEl.textContent = MODE_LABELS[timer.mode];

    const toggle = $("#timer-toggle");
    if (toggle) {
      toggle.innerHTML = icon(timer.running ? "pause" : "play") + (timer.running ? "Pause" : "Start");
      toggle.setAttribute("aria-label", timer.running ? "Pause timer" : "Start timer");
    }

    const hint = $("#timer-hint");
    if (hint) {
      const every = state.settings.pomodoro.longEvery;
      hint.textContent = `Session ${(timer.cycle % every) + 1} of ${every}`;
    }

    $$("#mode-switch [data-mode]").forEach((btn) => {
      const on = btn.dataset.mode === timer.mode;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  const name = state.settings.appName || APP_NAME;
  document.title = timer.running
    ? `${fmtMs(timer.remaining)} · ${name}`
    : `${name} — Personal Dashboard`;
}
