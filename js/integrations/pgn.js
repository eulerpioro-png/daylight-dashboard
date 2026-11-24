
import { PgnList } from "../../lib/cm-pgn/src/PgnList.js";

export function parsePgnText(text) {
  const source = String(text || "").trim();

  if (!source) {
    throw new Error("The PGN file is empty.");
  }

  const games = PgnList.parse(source);

  if (!games.length) {
    throw new Error("No valid games found in the PGN file.");
  }

  return games;
}
