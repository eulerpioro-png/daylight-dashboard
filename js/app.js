import { ROUTES } from "./constants.js";
import { setState, loadState } from "./store.js";
import { applyTheme } from "./theme.js";
import { timer, modeDuration, updateTimerUI } from "./timer.js";
import { ui, buildNav, renderView, updateNavActive } from "./router.js";
import { bindEvents } from "./events.js";
import { tickClock } from "./clock.js";

function init() {
  setState(loadState());
  applyTheme();
  buildNav();
  bindEvents();

  const hash = (location.hash || "").replace("#", "");
  ui.route = ROUTES.includes(hash) ? hash : "dashboard";
  timer.remaining = modeDuration(timer.mode);

  renderView(false);
  updateNavActive();
  updateTimerUI();

  tickClock();
  setInterval(tickClock, 1000);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
