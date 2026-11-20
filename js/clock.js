import { $, dateKey, greeting } from "./utils.js";
import { state } from "./store.js";
import { ui, renderView } from "./router.js";

let lastDay = dateKey();

export function clockString() {
  return new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export function tickClock() {
  const now = new Date();

  const ct = $("#clock-time");
  if (ct) ct.textContent = now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const cd = $("#clock-date");
  if (cd) cd.textContent = now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

  const heroTime = $("#hero-time");
  if (heroTime) heroTime.textContent = clockString();

  const heroGreet = $("#hero-greet");
  if (heroGreet) {
    heroGreet.textContent = greeting() + (state.settings.userName ? `, ${state.settings.userName}` : "");
  }

  const heroDate = $("#hero-date");
  if (heroDate) {
    heroDate.textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  }

  const today = dateKey();
  if (today !== lastDay) {
    lastDay = today;
    if (["dashboard", "tasks", "habits"].includes(ui.route)) {
      renderView(false);
    }
  }
}
