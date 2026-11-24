export const APP_NAME = "Daylight";
export const STORAGE_KEY = "daylight.v1";
export const RING_CIRCUMFERENCE = 2 * Math.PI * 104;

export const ROUTES = [
  "dashboard",
  "tasks",
  "habits",
  "focus",
  "notes",
  "stats",
  "lichess",
  "chess",
  "settings"
];

export const ROUTE_TITLES = {
  dashboard: "Dashboard",
  tasks: "Tasks",
  habits: "Habits",
  focus: "Focus",
  notes: "Notes",
  stats: "Statistics",
  lichess: "Lichess",
  chess: "Chess",
  settings: "Settings"
};

export const MOBILE_TITLES = {
  dashboard: "Home",
  tasks: "Tasks",
  habits: "Habits",
  focus: "Focus",
  notes: "Notes",
  stats: "Stats",
  lichess: "Lichess",
  settings: "Settings"
};

export const ACCENTS = ["#6366f1", "#8b5cf6", "#ec4899", "#ef4444", "#f59e0b", "#10b981", "#06b6d4", "#3b82f6"];
export const HABIT_COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#ef4444", "#f59e0b", "#10b981", "#06b6d4", "#3b82f6"];

export const DEFAULT_SETTINGS = {
  appName: APP_NAME,
  userName: "",
  theme: "dark",
  accent: "#6366f1",
  widgets: { tasks: true, habits: true, focus: true, quicknote: true, stats: true },
  pomodoro: { focus: 25, short: 5, long: 15, longEvery: 4, sound: true }
};

export const WIDGET_LABELS = {
  tasks: "Today's tasks",
  habits: "Habit tracker",
  focus: "Focus time",
  quicknote: "Quick note",
  stats: "Weekly progress"
};

export const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
export const MODE_LABELS = { focus: "Focus", short: "Short break", long: "Long break" };
