
import { icon } from "../icons.js";

export function viewLichess() {
  return `
    <div class="page-head">
      <div>
        <h1>Lichess</h1>
        <p class="muted small">Study library and game import</p>
      </div>
    </div>

    <div class="card">
      <div class="widget-head">
        <h2>Study library</h2>
        ${icon("library")}
      </div>

      <p class="muted small">
        View your Lichess studies and access them directly.
      </p>

      <form id="lichess-studies-form" >
        <div class="field">
          <span>Chess.com username</span>
          <input
            class="input"
            type="text"
            id="lichess-studies-chesscom"
            placeholder="Your Chess.com username"
            required
          >
        </div>
        <div class="field">
          <span>Lichess API token</span>
          <input
            class="input"
            type="password"
            id="lichess-studies-token"
            placeholder="Paste your API token"
            autocomplete="off"
            required
          >
        </div>

        <button
          class="btn btn-primary"
          type="submit"
          id="lichess-studies-btn"
        >
          ${icon("refresh-cw")}
          Load studies
        </button>
      </form>

      <div id="lichess-studies-status" class="small muted" aria-live="polite"></div>
      <div id="lichess-studies-list"></div>
    </div>

    <div class="card">
      <div class="widget-head">
        <h2>Import games</h2>
        ${icon("download")}
      </div>

      <p class="muted small">
        Import your 63 most recent Chess.com games into a Lichess study.
      </p>

      <form id="lichess-import-form">
        <div class="field">
          <span>Chess.com username</span>
          <input
            class="input"
            type="text"
            id="chesscom-username"
            placeholder="Your Chess.com username"
            required
          >
        </div>

        <div class="field">
          <span>Lichess API token</span>
          <input
            class="input"
            type="password"
            id="lichess-token"
            placeholder="Paste your API token"
            autocomplete="off"
            required
          >
        </div>

        <div class="field">
          <span>Study name</span>
          <input
            class="input"
            type="text"
            id="lichess-study-name"
            placeholder="Chess.com games"
            maxlength="100"
            required
          >
        </div>

        <button class="btn btn-primary" type="submit" id="lichess-import-btn">
          ${icon("download")}
          Import games
        </button>
      </form>

      <div id="lichess-status" class="small muted" aria-live="polite"></div>
      <div id="lichess-result"></div>
    </div>
  `;
}
