import { APP_NAME } from "./constants.js";
import { $, $$, hexToRgb, relLuminance } from "./utils.js";
import { state, saveState } from "./store.js";
import { icon } from "./icons.js";
import { timer } from "./timer.js";

export function applyTheme() {
  const root = document.documentElement;
  root.setAttribute("data-theme", state.settings.theme);
  root.style.setProperty("--accent", state.settings.accent);

  const rgb = hexToRgb(state.settings.accent);
  root.style.setProperty("--accent-rgb", `${rgb.r},${rgb.g},${rgb.b}`);
  root.style.setProperty("--accent-contrast", relLuminance(rgb) > 0.62 ? "#101319" : "#ffffff");

  updateBrand();
  updateThemeToggleIcon();
}

export function updateBrand() {
  const name = state.settings.appName || APP_NAME;
  $$(".brand-name").forEach((el) => { el.textContent = name; });
  if (!timer.running) document.title = `${name} — Personal Dashboard`;
}

export function updateThemeToggleIcon() {
  const isDark = state.settings.theme === "dark";
  const nextIcon = isDark ? icon("sun") : icon("moon");
  const nextLabel = isDark ? "Switch to light theme" : "Switch to dark theme";
  const tb = $("#theme-toggle");
  if (tb) {
    tb.innerHTML = nextIcon;
    tb.setAttribute("aria-label", nextLabel);
    tb.setAttribute("title", nextLabel);
  }
  const st = $("#sidebar-theme");
  if (st) {
    $(".theme-icon", st).innerHTML = nextIcon;
    $(".theme-label", st).textContent = nextLabel;
  }
}

export function setTheme(theme) {
  state.settings.theme = (theme === "light") ? "light" : "dark";
  applyTheme();
  saveState();
  $$("#theme-switch [data-theme-opt]").forEach((b) => {
    const on = b.dataset.themeOpt === state.settings.theme;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
}

export function setAccent(color) {
  if (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color)) return;
  state.settings.accent = color.toLowerCase();
  applyTheme();
  saveState();
  $$(".swatch[data-accent]").forEach((b) => {
    b.classList.toggle("active", b.dataset.accent.toLowerCase() === state.settings.accent);
  });
  const custom = $("#accent-custom");
  if (custom) custom.value = state.settings.accent;
}
