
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

function renderMoves(moves, container, isMainline = false) {
  moves.forEach((move) => {
    const group = createElement("span", "chess-move-group");

    if (move.color === "w") {
      group.append(
        createElement(
          "span",
          "chess-move-number",
          `${getMoveNumber(move)}. `
        )
      );
    } else if (move.ply === 2 || moves[0] === move) {
      group.append(
        createElement(
          "span",
          "chess-move-number",
          `${getMoveNumber(move)}... `
        )
      );
    }

      const moveButton = createElement("button", "chess-move", move.san);
      moveButton.type = "button";
      moveButton.dataset.action = "select-chess-move";
      moveButton.dataset.ply = move.ply;

      if (isMainline) {
        moveButton.dataset.action = "select-chess-move";
      }

    group.append(moveButton);

    (move.nags || []).forEach((nag) => {
      group.append(
        createElement(
          "span",
          "chess-nag",
          NAG_SYMBOLS[nag] || `$${nag}`
        )
      );
    });

    container.append(group);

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
