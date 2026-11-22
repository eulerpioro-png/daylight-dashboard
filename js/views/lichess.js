
import { icon } from "../icons.js";

export function viewLichess() {
  return `
    <div class="page-head">
      <div>
        <h1>Lichess</h1>
        <p class="muted small">Chess.com → Lichess</p>
      </div>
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
        <div class="form-group">
          <label for="chesscom-username">Chess.com username</label>
          <input
            class="input"
            type="text"
            id="chesscom-username"
            placeholder="Your Chess.com username"
            required
          >
        </div>

        <div class="form-group">
          <label for="lichess-token">Lichess API token</label>
          <input
            class="input"
            type="password"
            id="lichess-token"
            placeholder="Paste your API token"
            autocomplete="off"
            required
          >
        </div>

        <div class="form-group">
          <label for="lichess-study-name">Study name</label>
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
