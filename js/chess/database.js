
const DB_NAME = "daylight-chess";
const DB_VERSION = 1;
const GAMES_STORE = "games";

let dbPromise = null;

function createId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `game-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionToPromise(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

// Open the database and create its initial structure.
export function openChessDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(GAMES_STORE)) {
        const store = db.createObjectStore(GAMES_STORE, {
          keyPath: "id"
        });

        store.createIndex("playedAt", "playedAt", {
          unique: false
        });

        store.createIndex("importedAt", "importedAt", {
          unique: false
        });

        store.createIndex("source", "source", {
          unique: false
        });
      }
    };

    request.onsuccess = () => {
      const db = request.result;

      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };

      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };

    request.onblocked = () => {
      console.warn("Chess database upgrade is blocked.");
    };
  });

  return dbPromise;
}

// Save a game or update it if its ID already exists.
export async function saveGame(game) {
  if (!game?.pgn || typeof game.pgn !== "string") {
    throw new Error("A valid PGN string is required.");
  }

  const db = await openChessDatabase();

  const source = game.source || "manual";
  const sourceId = game.sourceId || null;

  const record = {
    id: game.id || (
      sourceId ? `${source}:${sourceId}` : createId()
    ),
    pgn: game.pgn,
    source,
    sourceId,
    playedAt: game.playedAt || "",
    importedAt: new Date().toISOString(),
    white: game.white || "",
    black: game.black || "",
    result: game.result || "",
    timeControl: game.timeControl || ""
  };

  const transaction = db.transaction(GAMES_STORE, "readwrite");
  const done = transactionToPromise(transaction);

  transaction.objectStore(GAMES_STORE).put(record);

  await done;

  return record;
}

// Retrieve one game by its ID.
export async function getGame(id) {
  const db = await openChessDatabase();
  const transaction = db.transaction(GAMES_STORE, "readonly");

  const request = transaction
    .objectStore(GAMES_STORE)
    .get(id);

  return requestToPromise(request);
}

// Retrieve all games, newest first.
export async function getAllGames() {
  const db = await openChessDatabase();
  const transaction = db.transaction(GAMES_STORE, "readonly");

  const request = transaction
    .objectStore(GAMES_STORE)
    .getAll();

  const games = await requestToPromise(request);

  return games.sort((a, b) => {
    const dateA = a.playedAt || a.importedAt;
    const dateB = b.playedAt || b.importedAt;

    return dateB.localeCompare(dateA);
  });
}

// Delete a game by its ID.
export async function deleteGame(id) {
  const db = await openChessDatabase();
  const transaction = db.transaction(GAMES_STORE, "readwrite");
  const done = transactionToPromise(transaction);

  transaction.objectStore(GAMES_STORE).delete(id);

  await done;
}

// Return the number of stored games.
export async function countGames() {
  const db = await openChessDatabase();
  const transaction = db.transaction(GAMES_STORE, "readonly");

  const request = transaction
    .objectStore(GAMES_STORE)
    .count();

  return requestToPromise(request);
}
