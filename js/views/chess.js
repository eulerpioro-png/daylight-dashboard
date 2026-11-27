import { icon } from "../icons.js";

export function viewChess() {
  return `
    <div class="page-head">
      <div class="page-title">
        ${icon("chess")}
        <div>
          <h1>Chess</h1>
          <p class="muted small">Your personal chess library</p>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="widget-head">
        <h2>Import games</h2>
        ${icon("chess")}
      </div>

      <div class="field">
        <span>Select a PGN file</span>
        <input
          class="input"
          type="file"
          id="chess-pgn-file"
          accept=".pgn,text/plain"
        >
      </div>

      <div
        id="chess-file-status"
        class="small muted"
        aria-live="polite"
      >
        Loading library...
      </div>
    </div>

    <div class="card chess-library-card">
      <div class="widget-head">
        <h2>Game library</h2>
        ${icon("book-open")}
      </div>

      <div id="chess-viewer"></div>
    </div>
  `;
}