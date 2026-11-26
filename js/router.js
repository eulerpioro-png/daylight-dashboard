import { HABIT_COLORS, ROUTES, ROUTE_TITLES, MOBILE_TITLES } from "./constants.js";
import { $, $$, esc } from "./utils.js";
import { icon } from "./icons.js";
import { updateTimerUI } from "./timer.js";
import { viewDashboard } from "./views/dashboard.js";
import { viewTasks } from "./views/tasks.js";
import { viewHabits } from "./views/habits.js";
import { viewFocus } from "./views/focus.js";
import { viewNotes } from "./views/notes.js";
import { viewStats } from "./views/stats.js";
import { viewSettings } from "./views/settings.js";
import { viewLichess } from "./views/lichess.js";
import { viewChess } from "./views/chess.js";

export const ui = {
  route: "dashboard",
  taskFilter: "all",
  taskSort: "created",
  habitColor: HABIT_COLORS[0]
};

const VIEWS = {
  dashboard: viewDashboard,
  tasks: viewTasks,
  habits: viewHabits,
  focus: viewFocus,
  notes: viewNotes,
  stats: viewStats,
  settings: viewSettings,
  lichess: viewLichess,
  chess: viewChess,
};

export function renderView(animate) {
  const view = $("#view");
  if (!view) return;

  view.innerHTML = VIEWS[ui.route]();

  if (animate) {
    view.classList.remove("view-enter");
    void view.offsetWidth;
    view.classList.add("view-enter");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  const title = $("#page-title");
  if (title) title.textContent = ROUTE_TITLES[ui.route];

  if (ui.route === "focus") updateTimerUI();
  
  if (ui.route === "chess") {
    window.dispatchEvent(
      new Event("daylight:chess-view-rendered")
    );
  }
}

export function updateNavActive() {
  $$("[data-nav]").forEach((el) => {
    const on = el.dataset.nav === ui.route;
    el.classList.toggle("active", on);
    if (el.classList.contains("nav-item") || el.classList.contains("mnav-item")) {
      if (on) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    }
  });
}

export function navigate(route) {
  if (!ROUTES.includes(route)) route = "dashboard";
  const changed = ui.route !== route;
  ui.route = route;
  if (location.hash !== `#${route}`) {
    try { history.replaceState(null, "", `#${route}`); } catch (e) { /* ignore */ }
  }
  renderView(changed);
  updateNavActive();
}

export function buildNav() {
  const nav = $(".nav");
  if (nav) {
    nav.innerHTML = ROUTES.map((r) => `
      <button type="button" class="nav-item" data-nav="${r}">
        ${icon(r)}<span>${esc(ROUTE_TITLES[r])}</span>
      </button>
    `).join("");
  }
  const mnav = $(".mobile-nav");
  if (mnav) {
    mnav.innerHTML = ROUTES.map((r) => `
      <button type="button" class="mnav-item" data-nav="${r}">
        ${icon(r)}<span>${esc(MOBILE_TITLES[r])}</span>
      </button>
    `).join("");
  }
}
