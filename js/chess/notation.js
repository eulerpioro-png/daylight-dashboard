
const NAG_SYMBOLS = {
  1: "!",
  2: "?",
  3: "!!",
  4: "??",
  5: "!?",
  6: "?!"
};

function createElement(tag, className, text = "") {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text) element.textContent = text;

  return element;
}

function getMoveNumber(move) {
  return Math.ceil(move.ply / 2);
}

function appendComments(container, comments = []) {
  comments.forEach((comment) => {
    const evalMatch = comment.match(/\[%eval\s+([^\]]+)\]/);
    const clockMatch = comment.match(/\[%clk\s+([^\]]+)\]/);

    const cleanComment = comment
      .replace(/\[%eval\s+[^\]]+\]/g, "")
      .replace(/\[%clk\s+[^\]]+\]/g, "")
      .trim();

    if (evalMatch) {
      container.append(
        createElement("span", "chess-eval", evalMatch[1])
      );
    }

    if (clockMatch) {
      container.append(
        createElement("span", "chess-clock", clockMatch[1])
      );
    }

    if (cleanComment) {
      container.append(
        createElement("div", "chess-comment", cleanComment)
      );
    }
  });
}

function renderVariation(moves) {
  const container = createElement("div", "chess-variation");

  renderMoves(moves, container, false);

  return container;
}

function renderMoves(moves, container) {
  let currentRow = null;
  let currentMoveNumber = null;

  moves.forEach((move) => {
    const moveNumber = getMoveNumber(move);

    if (move.color === "w" || !currentRow || currentMoveNumber !== moveNumber) {
      currentRow = createElement("div", "chess-move-row");
      currentMoveNumber = moveNumber;

      const number = move.color === "w"
        ? `${moveNumber}.`
        : `${moveNumber}...`;

      currentRow.append(
        createElement("span", "chess-move-number", number)
      );

      container.append(currentRow);
    }

    const group = createElement("span", "chess-move-group");

    const moveButton = createElement("button", "chess-move", move.san);
    moveButton.type = "button";
    moveButton.dataset.action = "select-chess-move";
    moveButton.dataset.moveId = move._daylightId;

    group.append(moveButton);

    (move.nags || []).forEach((nag) => {
      group.append(
        createElement("span", "chess-nag", NAG_SYMBOLS[nag] || `$${nag}`)
      );
    });

    currentRow.append(group);

    appendComments(container, move.startingComments);
    appendComments(container, move.comments);

    (move.variations || []).forEach((variation) => {
      container.append(renderVariation(variation));
    });
  });
}

export function renderChessNotation(game, container) {
  container.replaceChildren();

  appendComments(container, game.history.gameComment);

  renderMoves(game.history.moves, container, true);
}
