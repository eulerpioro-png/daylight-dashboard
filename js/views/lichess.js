
import { icon } from "../icons.js";



export function viewLichess() {
  return `
    <div id="lichess-view">
      <div class="page-head">
        <div class="page-title">
          ${icon("lichess")}
          <div>
            <h1>Lichess</h1>
            <p class="muted small">Study library and game import</p>
          </div>
        </div>
      </div>

      <div class="lichess-layout">

        <!-- Left column: connection and commands -->
        <aside class="lichess-controls">

          <section class="card">
            <div class="widget-head">
              <h2>Lichess connection</h2>
            </div>

            <p class="muted small">
              Connect your account to browse studies and import games.
            </p>

            <p class="small">
              <a href="https://lichess.org/account/oauth/token"
                 target="_blank"
                 rel="noopener noreferrer">Create API token</a>
              ·
              <a href="https://lichess.org/api#tag/Studies"
                 target="_blank"
                 rel="noopener noreferrer">API documentation</a>
            </p>

            <form id="lichess-connect-form">
              <div class="field">
                <span>Lichess API token</span>
                <input
                  class="input"
                  type="password"
                  id="lichess-api-token"
                  placeholder="Paste your API token"
                  autocomplete="off"
                  required
                >
              </div>

              <button class="btn btn-primary" type="submit">
                ${icon("refresh-cw")}
                Connect
              </button>
            </form>

            <div class="divider"></div>

            <div class="widget-head">
              <h3>Create study</h3>
              ${icon("plus")}
            </div>

            <form id="lichess-create-study-form">
              <div class="field">
                <span>Study name</span>
                <input
                  class="input"
                  type="text"
                  id="lichess-new-study-name"
                  placeholder="e.g. Chess games 2026"
                  maxlength="100"
                  required
                >
              </div>

              <button class="btn btn-primary" type="submit">
                ${icon("plus")}
                Create study
              </button>
            </form>

            <div id="lichess-create-status"
                 class="small muted"
                 aria-live="polite"></div>
          </section>

          <section class="card">
            <div class="widget-head">
              <h2>Chess.com</h2>
              ${icon("download")}
            </div>

            <p class="muted small">
              Fetch your most recent public games.
            </p>

            <form id="chesscom-fetch-form">
              <div class="field">
                <span>Chess.com username</span>
                <input
                  class="input"
                  type="text"
                  id="chesscom-player"
                  placeholder="Chess.com username"
                  required
                >
              </div>

              <div class="field">
                <span>Number of recent games</span>
                <input
                  class="input"
                  type="number"
                  id="chesscom-game-limit"
                  min="1"
                  max="64"
                  value="25"
                  required
                >
              </div>

              <button
                class="btn btn-primary"
                type="submit"
                id="chesscom-fetch-btn"
              >
                ${icon("refresh-cw")}
                Fetch games
              </button>
            </form>
          </section>

        </aside>

        <!-- Right column: status and results -->
        <main class="lichess-results">

          <section class="card">
            <div class="widget-head">
              <h2>Study library</h2>
              ${icon("book-open")}
            </div>

            <div id="lichess-status"
                 class="small muted"
                 aria-live="polite">Not connected</div>

            <div id="lichess-studies-list"></div>
          </section>

          <section class="card lichess-results-card">
            <details id="chesscom-results-details">
              <summary class="widget-head lichess-accordion-header">
                <h2>Game results</h2>
                <span class="muted small" id="chesscom-preview-count"></span>
                ${icon("chevron-down")}
              </summary>

              <div class="lichess-accordion-content">
                <div class="widget-head">
                  <h3>Status</h3>
                </div>

                <div
                  id="chesscom-fetch-status"
                  class="small muted"
                  aria-live="polite"
                >
                  No games loaded.
                </div>

                <div id="chesscom-preview" hidden>
                  <div class="divider"></div>

                  <div id="chesscom-preview-list"></div>

                  <div class="field">
                    <span>Import destination</span>
                    <select class="input" id="lichess-target-study">
                      <option value="">Select a Lichess study</option>
                    </select>
                  </div>

                  <div class="lichess-transfer-actions">
                    <button
                      class="btn btn-secondary"
                      type="button"
                      data-action="download-chesscom-pgn"
                    >
                      ${icon("file-down")}
                      Download PGN
                    </button>

                    <button
                      class="btn btn-primary"
                      type="button"
                      data-action="import-chesscom-pgn"
                    >
                      ${icon("upload")}
                      Import to study
                    </button>

                    <button
                      class="btn btn-ghost"
                      type="button"
                      data-action="reset-chesscom-preview"
                    >
                      Reset
                    </button>
                  </div>

                  <div
                    id="chesscom-export-status"
                    class="small muted"
                    aria-live="polite"
                  ></div>
                </div>
              </div>
            </details>
          </section>

        </main>
      </div>
    </div>
  `;
}

