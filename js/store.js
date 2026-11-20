import { STORAGE_KEY, DEFAULT_SETTINGS, HABIT_COLORS } from "./constants.js";
import { uid, clamp, isObj, isNum, isDateKey, dateKey } from "./utils.js";
import { toast } from "./ui.js";

export function defaultSettings() {
  return {
    appName: DEFAULT_SETTINGS.appName,
    userName: DEFAULT_SETTINGS.userName,
    theme: DEFAULT_SETTINGS.theme,
    accent: DEFAULT_SETTINGS.accent,
    widgets: { ...DEFAULT_SETTINGS.widgets },
    pomodoro: { ...DEFAULT_SETTINGS.pomodoro }
  };
}

export function defaultState() {
  return { tasks: [], habits: [], notes: [], sessions: [], settings: defaultSettings() };
}

export let state = defaultState();

export function setState(newState) {
  state = newState;
}

function normTask(t) {
  if (!isObj(t)) return null;
  const title = typeof t.title === "string" ? t.title.trim() : "";
  if (!title) return null;
  return {
    id: typeof t.id === "string" && t.id ? t.id : uid(),
    title: title.slice(0, 200),
    notes: typeof t.notes === "string" ? t.notes.slice(0, 2000) : "",
    priority: ["low", "medium", "high"].includes(t.priority) ? t.priority : "medium",
    due: isDateKey(t.due) ? t.due : "",
    done: !!t.done,
    createdAt: isNum(t.createdAt) ? t.createdAt : Date.now(),
    completedAt: isNum(t.completedAt) ? t.completedAt : null
  };
}

function normHabit(h) {
  if (!isObj(h)) return null;
  const name = typeof h.name === "string" ? h.name.trim() : "";
  if (!name) return null;
  const log = {};
  if (isObj(h.log)) {
    for (const k in h.log) {
      if (isDateKey(k) && h.log[k]) log[k] = true;
    }
  }
  return {
    id: typeof h.id === "string" && h.id ? h.id : uid(),
    name: name.slice(0, 80),
    color: (typeof h.color === "string" && /^#[0-9a-fA-F]{6}$/.test(h.color)) ? h.color : HABIT_COLORS[0],
    createdAt: isNum(h.createdAt) ? h.createdAt : Date.now(),
    log
  };
}

function normNote(n) {
  if (!isObj(n)) return null;
  const title = typeof n.title === "string" ? n.title.trim() : "";
  const body = typeof n.body === "string" ? n.body : "";
  if (!title && !body.trim()) return null;
  return {
    id: typeof n.id === "string" && n.id ? n.id : uid(),
    title: title.slice(0, 120),
    body: body.slice(0, 20000),
    createdAt: isNum(n.createdAt) ? n.createdAt : Date.now(),
    updatedAt: isNum(n.updatedAt) ? n.updatedAt : Date.now()
  };
}

function normSession(s) {
  if (!isObj(s)) return null;
  const minutes = Math.round(Number(s.minutes));
  if (!isFinite(minutes) || minutes <= 0 || minutes > 600) return null;
  return {
    id: typeof s.id === "string" && s.id ? s.id : uid(),
    at: isNum(s.at) ? s.at : Date.now(),
    date: isDateKey(s.date) ? s.date : dateKey(),
    minutes
  };
}

function normSettings(input) {
  const out = defaultSettings();
  if (!isObj(input)) return out;
  if (typeof input.appName === "string" && input.appName.trim()) out.appName = input.appName.trim().slice(0, 30);
  if (typeof input.userName === "string") out.userName = input.userName.trim().slice(0, 40);
  if (input.theme === "light" || input.theme === "dark") out.theme = input.theme;
  if (typeof input.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(input.accent)) out.accent = input.accent;
  if (isObj(input.widgets)) {
    for (const k in out.widgets) {
      if (typeof input.widgets[k] === "boolean") out.widgets[k] = input.widgets[k];
    }
  }
  if (isObj(input.pomodoro)) {
    const limits = { focus: [1, 120], short: [1, 30], long: [1, 60], longEvery: [1, 12] };
    ["focus", "short", "long", "longEvery"].forEach((k) => {
      const v = Math.round(Number(input.pomodoro[k]));
      if (isFinite(v)) out.pomodoro[k] = clamp(v, limits[k][0], limits[k][1]);
    });
    if (typeof input.pomodoro.sound === "boolean") out.pomodoro.sound = input.pomodoro.sound;
  }
  return out;
}

export function normalizeState(input) {
  const s = defaultState();
  if (!isObj(input)) return s;
  if (Array.isArray(input.tasks)) s.tasks = input.tasks.map(normTask).filter(Boolean);
  if (Array.isArray(input.habits)) s.habits = input.habits.map(normHabit).filter(Boolean);
  if (Array.isArray(input.notes)) s.notes = input.notes.map(normNote).filter(Boolean);
  if (Array.isArray(input.sessions)) s.sessions = input.sessions.map(normSession).filter(Boolean);
  s.settings = normSettings(input.settings);
  if (s.sessions.length > 800) s.sessions = s.sessions.slice(-800);
  return s;
}

export function loadState() {
  let raw = null;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { console.warn("localStorage unavailable:", e); }
  if (!raw) return defaultState();
  try {
    return normalizeState(JSON.parse(raw));
  } catch (e) {
    console.warn("Stored data was malformed, starting fresh.", e);
    return defaultState();
  }
}

let saveTimer = null;
export function saveState() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Could not save data:", e);
      toast("Could not save — storage may be full.", "error");
    }
  }, 60);
}
