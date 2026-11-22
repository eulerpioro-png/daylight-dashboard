
const LICHESS_API = "https://lichess.org/api";

async function lichessRequest(endpoint, token, body) {
  if (!token || !token.trim()) {
    throw new Error("Enter your Lichess API token.");
  }

  const response = await fetch(`${LICHESS_API}${endpoint}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json"
    },
    body: new URLSearchParams(body)
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `Lichess API error (${response.status}): ${responseText}`
    );
  }

  if (!responseText) return null;

  try {
    return JSON.parse(responseText);
  } catch {
    return responseText;
  }
}

export async function createStudy(token, name) {
  const studyName = String(name).trim();

  if (!studyName) {
    throw new Error("Enter a study name.");
  }

  const result = await lichessRequest("/study", token, {
    name: studyName,
    visibility: "unlisted",
    computer: "owner",
    explorer: "owner",
    cloneable: "nobody",
    shareable: "owner",
    chat: "nobody"
  });

  if (!result?.id) {
    throw new Error("Lichess did not return a study ID.");
  }

  return {
    id: result.id,
    url: `https://lichess.org/study/${result.id}`
  };
}

export async function importPgn(token, studyId, pgn) {
  if (!studyId) {
    throw new Error("A study ID is required.");
  }

  if (!pgn || !pgn.trim()) {
    throw new Error("There is no PGN to import.");
  }

  return lichessRequest(
    `/study/${encodeURIComponent(studyId)}/import-pgn`,
    token,
    { pgn }
  );
}
