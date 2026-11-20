import { STORAGE_KEY, ACCENTS, WIDGET_LABELS } from "../constants.js";
import { esc } from "../utils.js";
import { state } from "../store.js";
import { icon } from "../icons.js";

export function viewSettings() {
  const s = state.settings;

  const swatches = ACCENTS.map((c) =>
    `<button type="button" class="swatch${c.toLowerCase() === s.accent.toLowerCase() ? " active" : ""}" data-accent="${c}" style="--sw:${c}" aria-label="Accent colour ${c}"></button>`
  ).join("");

  const widgetToggles = Object.keys(WIDGET_LABELS).map((k) => `
    <label class="switch-row">
      <span class="switch-label">${esc(WIDGET_LABELS[k])}</span>
      <span class="switch"><input type="checkbox" data-widget="${k}"${s.widgets[k] ? " checked" : ""}><span class="track"></span></span>
    </label>`
  ).join("");

  let storageSize = "—";
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    storageSize = raw ? `${Math.round((raw.length / 1024) * 10) / 10} KB` : "0 KB";
  } catch (e) { storageSize = "unavailable"; }

  return `
    <div class="page-head">
      <div>
        <h1>Settings</h1>
        <p class="muted small">Personalise Daylight and manage your data</p>
      </div>
    </div>

    <div class="settings-grid">
      <section class="card">
        <h2 class="card-title">Profile</h2>
        <label class="field"><span>App name</span>
          <input class="input" id="set-appname" maxlength="30" value="${esc(s.appName)}" placeholder="Daylight">
        </label>
        <label class="field"><span>Your name</span>
          <input class="input" id="set-username" maxlength="40" value="${esc(s.userName)}" placeholder="Optional">
        </label>
      </section>

      <section class="card">
        <h2 class="card-title">Appearance</h2>
        <div class="field"><span>Theme</span>
          <div class="segmented" id="theme-switch" role="group" aria-label="Theme">
            <button type="button" data-theme-opt="light" class="${s.theme === "light" ? "active" : ""}" aria-pressed="${s.theme === "light"}">Light</button>
            <button type="button" data-theme-opt="dark" class="${s.theme === "dark" ? "active" : ""}" aria-pressed="${s.theme === "dark"}">Dark</button>
          </div>
        </div>
        <div class="field"><span>Accent colour</span>
          <div class="swatches" style="flex-wrap:wrap;gap:8px">${swatches}
            <input type="color" class="color-input" id="accent-custom" value="${esc(s.accent)}" aria-label="Custom accent colour">
          </div>
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">Dashboard widgets</h2>
        ${widgetToggles}
      </section>

      <section class="card">
        <h2 class="card-title">Data</h2>
        <p class="muted small" style="margin-bottom:16px">Everything is stored locally in this browser. Nothing is sent anywhere. Current size: ${esc(storageSize)}.</p>
        <div class="row">
          <button class="btn" type="button" data-action="export">${icon("download")}Export JSON</button>
          <button class="btn" type="button" data-action="import">${icon("upload")}Import JSON</button>
          <button class="btn btn-danger" type="button" data-action="reset">${icon("trash")}Reset all data</button>
        </div>
        <input type="file" id="import-file" accept="application/json,.json" hidden>
      </section>

      <section class="card">
        <h2 class="card-title">About</h2>
        <p class="muted small">${esc(s.appName)} is an offline-first personal dashboard. Tasks, habits, notes and focus sessions are saved automatically as you work.</p>
      </section>
    </div>`;
}
