
const LICHESS_API = "https://lichess.org/api";

function getAuthHeaders(token, accept = "application/json") {
  if (!token || !token.trim()) {
    throw new Error("Enter your Lichess API token.");
  }

  return {
    Authorization: `Bearer ${token.trim()}`,
    Accept: accept
  };
}

async function lichessRequest(endpoint, token, body) {
  const response = await fetch(`${LICHESS_API}${endpoint}`, {
    method: "POST",
    headers: {
      ...getAuthHeaders(token),
      "Content-Type": "application/x-www-form-urlencoded"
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

export async function getStudies(token) {
  const headers = getAuthHeaders(token);

  // Get the authenticated user's profile.
  const accountResponse = await fetch(`${LICHESS_API}/account`, {
    headers
  });

  if (!accountResponse.ok) {
    throw new Error(
      `Could not access Lichess account (${accountResponse.status}).`
    );
  }

  const account = await accountResponse.json();

  if (!account.username) {
    throw new Error("Could not identify the Lichess username.");
  }

  // Fetch the user's studies.
  const studiesResponse = await fetch(
    `${LICHESS_API}/study/by/${encodeURIComponent(account.username)}`,
    {
      headers: getAuthHeaders(token, "application/x-ndjson")
    }
  );

  if (!studiesResponse.ok) {
    const errorText = await studiesResponse.text();

    throw new Error(
      `Could not fetch studies (${studiesResponse.status}): ${errorText}`
    );
  }

  const responseText = await studiesResponse.text();

  const studies = responseText
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));

  return studies
    .map((study) => ({
      id: study.id,
      name: study.name,
      createdAt: study.createdAt,
      updatedAt: study.updatedAt,
      url: `https://lichess.org/study/${study.id}`
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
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
