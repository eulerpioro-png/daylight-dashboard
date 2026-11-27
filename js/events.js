import { DEFAULT_SETTINGS, ROUTES } from "./constants.js";
import { $, $$, clamp, dateKey, isDateKey, uid } from "./utils.js";
import { state, saveState } from "./store.js";
import { setTheme, setAccent, updateBrand } from "./theme.js";
import { toast } from "./ui.js";
import { timer, startTimer, pauseTimer, resetTimer, skipTimer, setTimerMode, modeDuration, updateTimerUI, tickTimer } from "./timer.js";
import { toggleTask, editTask, deleteTask, toggleHabitDay, deleteHabit, editNote, deleteNote, saveQuickNote, exportData, importData, resetAllData, changeHabitMonth } from "./actions.js";
import { ui, navigate, renderView, updateNavActive } from "./router.js";
import { tickClock } from "./clock.js";
import {
  getRecentGames,
  getGamesSince,
  buildPgn,
  getGameInfo
} from "./integrations/chesscom.js";
import {
  getStudies,
  getStudyGames,
  getLatestStudyGame,
  createStudy,
  importPgn
} from "./integrations/lichess.js";
import { parsePgnText } from "./integrations/pgn.js";
import { Chessboard } from "../lib/cm-chessboard/src/Chessboard.js";
import { renderChessNotation } from "./chess/notation.js";
import {
  saveGame,
  getAllGames,
  deleteGame
} from "./chess/database.js";

const START_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

let activePgnGames = [];
let activeLichessToken = "";
let activeChesscomUsername = "";
let activeChessboard = null;
let currentPgnGameIndex = 0;
let currentPlyIndex = -1;
let activePgnMoveMap = new Map();
let activePgnLine = [];
let activePgnLineStartFen = START_FEN;

const pendingLichessSync = new Map();
const STUDY_GAME_LIMIT = 63;

window.addEventListener(
  "daylight:chess-view-rendered",
  loadChessLibrary
);


function renderChessGames(games) {
  const viewer = document.getElementById("chess-viewer");
  const status = document.getElementById("chess-file-status");

  if (!viewer || !status) return;

  activePgnGames = games;
  viewer.replaceChildren();

  status.textContent = `${games.length} games in library.`;

  if (!games.length) {
    const empty = document.createElement("p");
    empty.className = "muted small";
    empty.textContent = "Your library is empty. Import a PGN file to get started.";

    viewer.append(empty);
    return;
  }

  const layout = document.createElement("div");
  layout.className = "chess-layout";

  const list = document.createElement("div");
  list.className = "chess-game-list";

  const notation = document.createElement("div");
  notation.className = "chess-notation";

  games.forEach((game, index) => {
    const tags = game.header.tags;

    const entry = document.createElement("div");
    entry.className = "chess-game-entry";

    const item = document.createElement("button");
    item.type = "button";
    item.className = "chess-game-item";
    item.dataset.action = "select-chess-game";
    item.dataset.index = index;

    const title = document.createElement("strong");
    title.textContent =
      `${tags.White || "Unknown"} – ${tags.Black || "Unknown"}`;

    const metadata = document.createElement("p");
    metadata.className = "muted small";

    metadata.textContent =
      `${tags.Date || "Unknown date"} · ` +
      `${tags.Event || "Unknown event"} · ` +
      `${tags.Result || "*"}`;

    item.append(title, metadata);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "chess-game-delete";
    remove.dataset.action = "delete-chess-game";
    remove.dataset.gameId = game._daylightRecordId;
    remove.title = "Delete game";
    remove.setAttribute("aria-label", "Delete game");
    remove.textContent = "×";

    entry.append(item, remove);
    list.append(entry);
  });

  layout.append(list, notation);
  viewer.append(layout);

  selectChessGame(0);
}

function createPgnId(pgn) {
  let hash = 2166136261;

  for (let i = 0; i < pgn.length; i++) {
    hash ^= pgn.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(16);
}

function serializePgnGame(game) {
  const tags = game.header.tags;

  const headers = Object.entries(tags).map(([key, value]) => {
    const escapedValue = String(value)
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"');

    return `[${key} "${escapedValue}"]`;
  });

  const moves = game.render(false, true, true);

  return `${headers.join("\n")}\n\n${moves}`;
}

function registerPgnLine(moves, startFen) {
  moves.forEach((move, index) => {
    const moveId = String(activePgnMoveMap.size);

    move._daylightId = moveId;

    activePgnMoveMap.set(moveId, {
      move,
      line: moves,
      index,
      startFen
    });

    // Register variations branching from this move
    (move.variations || []).forEach((variation) => {
      const variationStartFen = move.previous?.fen || startFen;
      registerPgnLine(variation, variationStartFen);
    });
  });
}

function normalizeGameUrl(value) {
  if (!value) return "";

  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`
      .replace(/\/+$/, "")
      .toLowerCase();
  } catch {
    return String(value)
      .trim()
      .replace(/\/+$/, "")
      .toLowerCase();
  }
}

function renderLichessSyncPreview(studyId, games, details, studyGameCount) {
  details.replaceChildren();

  if (!games.length) {
    pendingLichessSync.delete(studyId);
    details.textContent = "Your study is up to date.";
    return;
  }

  pendingLichessSync.set(studyId, games);

  const remaining = Math.max(0, STUDY_GAME_LIMIT - studyGameCount);

  const summary = document.createElement("p");
  summary.textContent = `${games.length} new games found. ${remaining} chapter slots remaining.`;
  details.append(summary);

  const list = document.createElement("div");
  list.className = "lichess-sync-list";

  games.forEach((game) => {
    const info = getGameInfo(game);

    const item = document.createElement("div");
    item.className = "lichess-sync-item";

    const players = document.createElement("strong");
    players.textContent = `${info.white} – ${info.black}`;

    const metadata = document.createElement("span");
    metadata.className = "muted small";
    metadata.textContent =
      `${info.date.toLocaleDateString()} · ${info.result}`;

    item.append(players, metadata);

    list.append(item);
  });

  details.append(list);

  const importButton = document.createElement("button");
  importButton.type = "button";
  importButton.className = "btn btn-primary";
  importButton.dataset.action = "import-sync";
  importButton.dataset.id = studyId;
  importButton.textContent = `Import ${games.length} games`;
  importButton.disabled = games.length > remaining || remaining === 0;

  details.append(importButton);

  if (games.length > remaining) {
    const warning = document.createElement("p");
    warning.className = "muted small";
    warning.textContent =
      "There are not enough chapter slots. Create a continuation study before importing these games.";
    details.append(warning);
  }
}

function handleViewClick(e) {
  const themeBtn = e.target.closest("[data-theme-opt]");
  if (themeBtn) { setTheme(themeBtn.dataset.themeOpt); return; }

  const accentBtn = e.target.closest("[data-accent]");
  if (accentBtn) { setAccent(accentBtn.dataset.accent); return; }

  const filterBtn = e.target.closest("[data-filter]");
  if (filterBtn) {
    ui.taskFilter = filterBtn.dataset.filter;
    renderView(false);
    return;
  }

  const el = e.target.closest("[data-action]");
  if (!el) return;

  const { action, id } = el.dataset;

  switch (action) {
    case "delete-chess-game":
      deleteChessGame(el.dataset.gameId);
      break;
    case "select-chess-move":
      selectChessMove(el.dataset.moveId);
      break;
    case "chess-prev":
      navigateChessMove(-1);
      break;
    case "chess-next":
      navigateChessMove(1);
      break;
    case "select-chess-game":
      selectChessGame(Number(el.dataset.index));
      break;
    case "import-sync":
      handleLichessSyncImport(id, el);
      break;
    case "sync-study":
      handleLichessStudySync(id, el);
      break;
    case "inspect-study":
      handleLichessStudyInspect(id, el);
      break;
    case "change-habit-month":
    changeHabitMonth(Number(el.dataset.offset));
    break;

    case "toggle-task": toggleTask(id); break;
    case "edit-task": {
      const t = state.tasks.find((x) => x.id === id);
      if (t) editTask(t);
      break;
    }
    case "delete-task": deleteTask(id); break;
    case "new-task": editTask(null); break;

    case "toggle-habit": toggleHabitDay(id, dateKey()); break;
    case "toggle-habit-day": toggleHabitDay(id, el.dataset.day); break;
    case "delete-habit": deleteHabit(id); break;
    case "pick-color": {
      ui.habitColor = el.dataset.color;
      $$(".swatch[data-action='pick-color']").forEach((b) => {
        b.classList.toggle("active", b.dataset.color === ui.habitColor);
      });
      
      break;
    }

    case "open-note": {
      const n = state.notes.find((x) => x.id === id);
      if (n) editNote(n);
      break;
    }
    case "new-note": editNote(null); break;
    case "delete-note": deleteNote(id); break;

    case "timer-toggle": timer.running ? pauseTimer() : startTimer(); break;
    case "timer-reset": resetTimer(); break;
    case "timer-skip": skipTimer(); break;
    case "set-mode": setTimerMode(el.dataset.mode); break;

    case "quick-note-save": saveQuickNote(); break;

    case "export": exportData(); break;
    case "import": {
      const input = $("#import-file");
      if (input) input.click();
      break;
    }
    case "reset": resetAllData(); break;
  }
}

async function loadChessLibrary() {
  const status = document.getElementById("chess-file-status");

  if (!status) return;

  status.textContent = "Loading chess library...";

  try {
    const records = await getAllGames();

    const games = records
      .map((record) => {
        const game = parsePgnText(record.pgn)[0];

        if (game) {
          game._daylightRecordId = record.id;
        }

        return game;
      })
      .filter(Boolean);

    renderChessGames(games);

  } catch (error) {
    status.textContent = `Error: ${error.message}`;
    toast(error.message, "error");
  }
}

async function handleChessFileChange(input) {
  const file = input.files?.[0];
  const status = document.getElementById("chess-file-status");

  if (!file) return;

  status.textContent = "Reading PGN file...";
  activePgnGames = [];

  try {
    const text = await file.text();
    const games = parsePgnText(text);

    status.textContent = "Saving games to library...";

    const records = await Promise.all(
      games.map(async (game) => {
        const tags = game.header.tags;
        const pgn = serializePgnGame(game);

        const date = tags.Date || "";
        const playedAt = /^\d{4}\.\d{2}\.\d{2}$/.test(date)
          ? date.replace(/\./g, "-")
          : "";

        return saveGame({
          source: "manual",
          sourceId: createPgnId(pgn),
          pgn,
          playedAt,
          white: tags.White || "",
          black: tags.Black || "",
          result: tags.Result || "",
          timeControl: tags.TimeControl || ""
        });
      })
    );

    activePgnGames = games;

    status.textContent =
      `${file.name} · ${records.length} games saved to library.`;
    await loadChessLibrary();
  } catch (error) {
    activePgnGames = [];
    status.textContent = `Error: ${error.message}`;
    toast(error.message, "error");
  }
}


function selectChessGame(index) {
  const game = activePgnGames[index];
  const notation = document.querySelector(".chess-notation");

  if (!game || !notation) return;

  currentPgnGameIndex = index;
  currentPlyIndex = -1;

  // Destroy the previous board
  if (activeChessboard) {
    activeChessboard.destroy();
    activeChessboard = null;
  }

  notation.replaceChildren();

  const tags = game.header.tags;

  const initialFen =
    tags.SetUp === "1" && tags.FEN
      ? tags.FEN
      : START_FEN;

  // Reset move registry
  activePgnMoveMap.clear();

  activePgnLine = game.history.moves;
  activePgnLineStartFen = initialFen;

  registerPgnLine(game.history.moves, initialFen);

  const title = document.createElement("h2");
  title.textContent =
    `${tags.White || "Unknown"} – ${tags.Black || "Unknown"}`;

  const boardContainer = document.createElement("div");
  boardContainer.className = "chess-board";
  boardContainer.id = "chess-board";

  const controls = document.createElement("div");
  controls.className = "chess-controls";

  controls.innerHTML = `
    <button class="btn" data-action="chess-prev" disabled>
      Previous
    </button>
    <span class="chess-move-counter">Starting position</span>
    <button class="btn" data-action="chess-next">
      Next
    </button>
  `;

  const moves = document.createElement("div");
  moves.className = "chess-pgn-text";

  renderChessNotation(game, moves);

  const playArea = document.createElement("div");
  playArea.className = "chess-play-area";

  const boardPanel = document.createElement("div");
  boardPanel.className = "chess-board-panel";

  const movesPanel = document.createElement("div");
  movesPanel.className = "chess-moves-panel";

  boardPanel.append(boardContainer, controls);
  movesPanel.append(moves);

  playArea.append(boardPanel, movesPanel);
  notation.append(title, playArea);

  activeChessboard = new Chessboard(boardContainer, {
    position: initialFen,
    assetsUrl: "./lib/cm-chessboard/assets/"
  });

  document.querySelectorAll(".chess-game-item").forEach((item) => {
    item.classList.toggle(
      "active",
      Number(item.dataset.index) === index
    );
  });
}

async function deleteChessGame(id) {
  if (!id) return;

  try {
    await deleteGame(id);
    await loadChessLibrary();

    toast("Game deleted.", "success");
  } catch (error) {
    toast(error.message, "error");
  }
}

function updateChessPosition(index) {
  if (!activeChessboard) return;

  if (index < -1 || index >= activePgnLine.length) return;

  currentPlyIndex = index;

  const move = index === -1
    ? null
    : activePgnLine[index];

  const fen = move
    ? move.fen
    : activePgnLineStartFen;

  activeChessboard.setPosition(fen, true);

  // Highlight selected move
  document.querySelectorAll(".chess-move").forEach((button) => {
    button.classList.toggle(
      "active",
      move && button.dataset.moveId === move._daylightId
    );
  });

  const previousButton = document.querySelector(
    '[data-action="chess-prev"]'
  );

  const nextButton = document.querySelector(
    '[data-action="chess-next"]'
  );

  const counter = document.querySelector(".chess-move-counter");

  previousButton.disabled = index === -1;
  nextButton.disabled = index === activePgnLine.length - 1;

  counter.textContent = move
    ? `Move ${Math.ceil(move.ply / 2)} · ${
        move.color === "w" ? "White" : "Black"
      }`
    : "Line start";
}

function selectChessMove(moveId) {
  const entry = activePgnMoveMap.get(moveId);

  if (!entry) return;

  activePgnLine = entry.line;
  activePgnLineStartFen = entry.startFen;

  updateChessPosition(entry.index);
}

function navigateChessMove(direction) {
  updateChessPosition(currentPlyIndex + direction);
}

async function handleLichessStudyInspect(studyId, button) {
  const details = $(`#lichess-details-${studyId}`);

  if (!details || !activeLichessToken) {
    toast("Load your studies first.", "error");
    return;
  }

  button.disabled = true;
  button.textContent = "Loading...";
  details.textContent = "Reading study chapters...";

  try {
    const games = await getStudyGames(activeLichessToken, studyId);
    const latest = getLatestStudyGame(games);

    details.replaceChildren();

    const count = document.createElement("p");
    count.textContent = `${games.length} chapters`;
    details.append(count);

    if (!latest) {
      const message = document.createElement("p");
      message.className = "muted small";
      message.textContent = "No dated games found in this study.";
      details.append(message);
      return;
    }

    const latestLabel = document.createElement("p");
    latestLabel.className = "small";
    latestLabel.textContent = `Latest game: ${latest.date}`;

    const players = document.createElement("p");
    players.className = "muted small";
    players.textContent =
      `${latest.white} vs ${latest.black} · ${latest.result}`;

    details.append(latestLabel, players);

    if (latest.site) {
      const sourceLink = document.createElement("a");
      sourceLink.href = latest.site;
      sourceLink.target = "_blank";
      sourceLink.rel = "noopener noreferrer";
      sourceLink.textContent = "Original Chess.com game";
      details.append(sourceLink);
    }

  } catch (error) {
    details.textContent = `Error: ${error.message}`;
    toast(error.message, "error");

  } finally {
    button.disabled = false;
    button.textContent = "Inspect";
  }
}

async function handleLichessStudySync(studyId, button) {
  const details = document.getElementById(`lichess-details-${studyId}`);

  if (!activeLichessToken || !activeChesscomUsername) {
    toast("Load your studies with both accounts first.");
    return;
  }

  const originalText = button.textContent;

  button.disabled = true;
  button.textContent = "Checking...";
  details.textContent = "Comparing Chess.com games...";

  try {
    const studyGames = await getStudyGames(activeLichessToken, studyId);

    if (!studyGames.length) {
      throw new Error("This study has no games to compare.");
    }

    const datedGames = studyGames
      .filter((game) => game.timestamp !== null)
      .sort((a, b) => a.timestamp - b.timestamp);

    if (!datedGames.length) {
      throw new Error("Could not determine the study's earliest game date.");
    }

    const earliestTimestamp = datedGames[0].timestamp;

    const chesscomGames = await getGamesSince(
      activeChesscomUsername,
      earliestTimestamp
    );

    const existingUrls = new Set(
      studyGames
        .map((game) => normalizeGameUrl(game.site))
        .filter(Boolean)
    );

    const newGames = chesscomGames.filter((game) => {
      const url = normalizeGameUrl(game.url);
      return url && !existingUrls.has(url);
    });

    renderLichessSyncPreview(
      studyId,
      newGames,
      details,
      studyGames.length
    );
  } catch (error) {
    details.textContent = error.message;
    toast(error.message);
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

async function handleLichessSyncImport(studyId, button) {
  const details = document.getElementById(`lichess-details-${studyId}`);
  const games = pendingLichessSync.get(studyId);

  if (!games?.length) {
    toast("There are no pending games to import.");
    return;
  }

  const originalText = button.textContent;

  button.disabled = true;
  button.textContent = "Importing...";

  try {
    const pgn = buildPgn(games);

    await importPgn(activeLichessToken, studyId, pgn);

    pendingLichessSync.delete(studyId);

    details.replaceChildren();

    const message = document.createElement("p");
    message.textContent = `${games.length} games imported successfully.`;
    details.append(message);

    toast("Games imported successfully.");
  } catch (error) {
    button.disabled = false;
    button.textContent = originalText;

    toast(error.message);
  }
}
async function handleLichessImport(form) {
  const usernameInput = form.querySelector("#chesscom-username");
  const tokenInput = form.querySelector("#lichess-token");
  const nameInput = form.querySelector("#lichess-study-name");
  const button = form.querySelector("#lichess-import-btn");
  const status = $("#lichess-status");
  const result = $("#lichess-result");

  const username = usernameInput.value.trim();
  const token = tokenInput.value.trim();
  const studyName = nameInput.value.trim();

  if (!username || !token || !studyName) return;

  const originalButtonContent = button.innerHTML;
  let study = null;

  button.disabled = true;
  button.textContent = "Importing...";
  result.replaceChildren();

  try {
    status.textContent = "Fetching Chess.com games...";

    const games = await getRecentGames(username, 63);
    const pgn = buildPgn(games);

    status.textContent = `${games.length} games found. Creating Lichess study...`;

    study = await createStudy(token, studyName);

    status.textContent = "Importing games into Lichess...";

    await importPgn(token, study.id, pgn);

    status.textContent = `${games.length} games imported successfully.`;

    toast("Games imported successfully", "success");

  } catch (error) {
    status.textContent = `Error: ${error.message}`;
    toast(error.message, "error");

  } finally {
    tokenInput.value = "";
    button.disabled = false;
    button.innerHTML = originalButtonContent;

    if (study) {
      const link = document.createElement("a");
      link.href = study.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open Lichess study";

      result.replaceChildren(link);
    }
  }
}

function handleViewSubmit(e) {
  const form = e.target;
  if (form.id === "lichess-studies-form") {
  e.preventDefault();
  handleLichessStudies(form);
  return;
  }
  if (form.id === "lichess-import-form") {
  e.preventDefault();
  handleLichessImport(form);
  return;
  }

  if (form.id === "task-form") {
    e.preventDefault();
    const titleEl = $("#task-title");
    const title = titleEl ? titleEl.value.trim() : "";
    if (!title) {
      toast("Please enter a task title.", "error");
      if (titleEl) titleEl.focus();
      return;
    }
    const priorityEl = $("#task-priority");
    const dueEl = $("#task-due");

    state.tasks.unshift({
      id: uid(),
      title: title.slice(0, 200),
      notes: "",
      priority: priorityEl ? priorityEl.value : "medium",
      due: (dueEl && isDateKey(dueEl.value)) ? dueEl.value : "",
      done: false,
      createdAt: Date.now(),
      completedAt: null
    });
    saveState();
    renderView(false);
    const fresh = $("#task-title");
    if (fresh) fresh.focus();
    toast("Task added", "success");
    return;
  }

  if (form.id === "habit-form") {
    e.preventDefault();
    const nameEl = $("#habit-name");
    const name = nameEl ? nameEl.value.trim() : "";
    if (!name) {
      toast("Please name your habit.", "error");
      if (nameEl) nameEl.focus();
      return;
    }
    state.habits.push({
      id: uid(),
      name: name.slice(0, 80),
      color: ui.habitColor,
      createdAt: Date.now(),
      log: {}
    });
    saveState();
    renderView(false);
    const fresh = $("#habit-name");
    if (fresh) fresh.focus();
    toast("Habit created", "success");
  }
}

function handleViewChange(e) {
  const target = e.target;
  if (e.target.id === "chess-pgn-file") {
    handleChessFileChange(e.target);
    return;
  }
  
  if (target.id === "task-sort") {
    ui.taskSort = target.value;
    renderView(false);
    return;
  }

  if (target.id === "import-file") {
    const file = target.files && target.files;
    target.value = "";
    if (file) importData(file);
    return;
  }

  if (target.dataset.pomo) {
    const key = target.dataset.pomo;
    const limits = {
      focus: [1, 120],
      short: [1, 30],
      long: [1, 60],
      longEvery: [1, 12]
    };
    let value = parseInt(target.value, 10);
    if (!isFinite(value)) value = DEFAULT_SETTINGS.pomodoro[key];
    value = clamp(value, limits[key][0], limits[key][1]);
    target.value = value;
    state.settings.pomodoro[key] = value;
    saveState();
    if (!timer.running && !timer.started) {
      timer.remaining = modeDuration(timer.mode);
    }
    updateTimerUI();
    return;
  }

  if (target.hasAttribute("data-pomo-sound")) {
    state.settings.pomodoro.sound = !!target.checked;
    saveState();
    return;
  }

  if (target.dataset.widget) {
    const key = target.dataset.widget;
    if (key in state.settings.widgets) {
      state.settings.widgets[key] = !!target.checked;
      saveState();
      toast(target.checked ? "Widget shown" : "Widget hidden");
    }
    return;
  }

  if (target.id === "set-appname") {
    const v = target.value.trim();
    if (!v) { target.value = state.settings.appName; return; }
    state.settings.appName = v.slice(0, 30);
    saveState();
    updateBrand();
    return;
  }

  if (target.id === "set-username") {
    state.settings.userName = target.value.trim().slice(0, 40);
    saveState();
  }
}

function handleViewInput(e) {
  const target = e.target;
  if (target.id === "set-appname") {
    const v = target.value.trim();
    if (v) { state.settings.appName = v.slice(0, 30); saveState(); updateBrand(); }
    return;
  }
  if (target.id === "set-username") {
    state.settings.userName = target.value.trim().slice(0, 40);
    saveState();
    return;
  }
  if (target.id === "accent-custom") {
    setAccent(target.value);
  }
}

function handleViewKeydown(e) {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches('[data-action="open-note"]')) {
    e.preventDefault();
    const n = state.notes.find((x) => x.id === e.target.dataset.id);
    if (n) editNote(n);
  }
}

export function bindEvents() {
  document.addEventListener("click", (e) => {
    const navEl = e.target.closest("[data-nav]");
    if (navEl && !e.target.closest("#view")) navigate(navEl.dataset.nav);
  });

  const view = $("#view");
  view.addEventListener("click", (e) => {
    const navEl = e.target.closest("[data-nav]");
    if (navEl) { navigate(navEl.dataset.nav); return; }
    handleViewClick(e);
  });
  view.addEventListener("submit", handleViewSubmit);
  view.addEventListener("change", handleViewChange);
  view.addEventListener("input", handleViewInput);
  view.addEventListener("keydown", handleViewKeydown);

  const toggleTheme = () => setTheme(state.settings.theme === "dark" ? "light" : "dark");
  const tt = $("#theme-toggle");
  if (tt) tt.addEventListener("click", toggleTheme);
  const st = $("#sidebar-theme");
  if (st) st.addEventListener("click", toggleTheme);

  window.addEventListener("hashchange", () => {
    const route = (location.hash || "").replace("#", "");
    if (ROUTES.includes(route) && route !== ui.route) {
      ui.route = route;
      renderView(true);
      updateNavActive();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && timer.running) tickTimer();
    if (!document.hidden) tickClock();
  });

  document.addEventListener("keydown", (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= ROUTES.length) {
      e.preventDefault();
      navigate(ROUTES[n - 1]);
    }
  });
}
