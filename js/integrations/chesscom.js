
const CHESSCOM_API = "https://api.chess.com/pub";

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" }
  });

  if (!response.ok) {
    throw new Error(`Chess.com API error (${response.status})`);
  }

  return response.json();
}

function getGameTimestamp(game) {
  return game.end_time || game.start_time || 0;
}

export async function getRecentGames(username, limit = 10) {
  const player = String(username).trim().toLowerCase();

  if (!player) {
    throw new Error("Enter a Chess.com username.");
  }

  const count = Math.max(1, Math.min(64, Number(limit) || 10));
  const archivesUrl =
    `${CHESSCOM_API}/player/${encodeURIComponent(player)}/games/archives`;

  const archiveData = await fetchJson(archivesUrl);
  const archives = (archiveData.archives || []).slice().reverse();

  if (!archives.length) {
    throw new Error("No game archives found for this player.");
  }

  const games = [];

  for (const archiveUrl of archives) {
    const data = await fetchJson(archiveUrl);

    if (Array.isArray(data.games)) {
      games.push(...data.games);
    }

    if (games.length >= count) break;
  }

  games.sort((a, b) => getGameTimestamp(b) - getGameTimestamp(a));

  const selected = games.slice(0, count);

  if (!selected.length) {
    throw new Error("No games found in the available archives.");
  }

  const missingPgn = selected.some((game) => !game.pgn);

  if (missingPgn) {
    throw new Error("Some games do not contain PGN data.");
  }

  return selected;
}

export function buildPgn(games) {
  if (!Array.isArray(games) || !games.length) {
    throw new Error("There are no games to export.");
  }

  return games
    .map((game) => String(game.pgn || "").trim())
    .filter(Boolean)
    .join("\n\n");
}

export function getGameInfo(game) {
  return {
    date: new Date(getGameTimestamp(game) * 1000),
    white: game.white?.username || "Unknown",
    black: game.black?.username || "Unknown",
    result: game.white?.result || "*",
    timeClass: game.time_class || "Unknown",
    url: game.url || ""
  };
}
