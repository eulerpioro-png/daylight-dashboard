import { $, esc } from "./utils.js";
import { icon } from "./icons.js";

export function toast(message, type) {
  const root = $("#toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = "toast" + (type ? ` ${type}` : "");
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
  }, 2700);
}

export function confirmDialog(message, confirmLabel, danger) {
  return new Promise((resolve) => {
    const root = $("#modal-root");
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-msg">
          <p class="modal-msg" id="confirm-msg">${esc(message)}</p>
          <div class="modal-actions">
            <span class="spacer"></span>
            <button type="button" class="btn" data-confirm="0">Cancel</button>
            <button type="button" class="btn ${danger === false ? "btn-primary" : "btn-danger-solid"}" data-confirm="1">
              ${esc(confirmLabel || "Confirm")}
            </button>
          </div>
        </div>
      </div>`;

    const backdrop = $(".modal-backdrop", root);
    const close = (value) => {
      root.innerHTML = "";
      document.removeEventListener("keydown", onKey);
      resolve(value);
    };
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); close(false); }
    };

    backdrop.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-confirm]");
      if (btn) { close(btn.dataset.confirm === "1"); return; }
      if (e.target === backdrop) close(false);
    });
    document.addEventListener("keydown", onKey);
    const cancelBtn = $('[data-confirm="0"]', root);
    if (cancelBtn) cancelBtn.focus();
  });
}

export function openFormModal(opts) {
  const root = $("#modal-root");
  root.innerHTML = `
    <div class="modal-backdrop">
      <form class="modal" role="dialog" aria-modal="true" novalidate>
        <h2 class="modal-title">${esc(opts.title)}</h2>
        <div class="modal-body">${opts.body}</div>
        <div class="modal-actions">
          ${opts.onDelete ? `<button type="button" class="btn btn-danger" data-modal-delete>${icon("trash")} Delete</button>` : ""}
          <span class="spacer"></span>
          <button type="button" class="btn" data-modal-cancel>Cancel</button>
          <button type="submit" class="btn btn-primary">${esc(opts.submitLabel || "Save")}</button>
        </div>
      </form>
    </div>`;

  const backdrop = $(".modal-backdrop", root);
  const form = $("form", root);
  const close = () => {
    root.innerHTML = "";
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
  };
  document.addEventListener("keydown", onKey);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = {};
    new FormData(form).forEach((value, key) => {
      data[key] = typeof value === "string" ? value.trim() : value;
    });
    opts.onSubmit(data, close);
  });

  $("[data-modal-cancel]", root).addEventListener("click", close);
  const delBtn = $("[data-modal-delete]", root);
  if (delBtn && opts.onDelete) {
    delBtn.addEventListener("click", () => opts.onDelete(close));
  }
  backdrop.addEventListener("mousedown", (e) => {
    if (e.target === backdrop) close();
  });

  const first = form.querySelector("input:not([type=hidden]), textarea, select");
  if (first) { first.focus(); if (first.select && first.type !== "date") first.select(); }
}
