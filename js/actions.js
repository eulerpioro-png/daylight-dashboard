import { APP_NAME } from "./constants.js";
import { $, uid, esc, dateKey, addDays, isDateKey, isObj } from "./utils.js";
import { state, setState, defaultState, normalizeState, saveState } from "./store.js";
import { confirmDialog, openFormModal, toast } from "./ui.js";
import { applyTheme } from "./theme.js";
import { timer, resetTimer } from "./timer.js";
import { renderView, updateNavActive } from "./router.js";

export function focusMinutesOn(key) {
  return state.sessions.reduce((sum, s) => sum + (s.date === key ? s.minutes : 0), 0);
}

export function sessionsOn(key) {
  return state.sessions.filter((s) => s.date === key);
}

export function habitStreak(habit) {
  let streak = 0;
  let day = dateKey(new Date());

  // If today is not completed, check yesterday.
  if (!habit.log[day]) {
    day = dateKey(addDays(new Date(), -1));
  }

  while (habit.log[day]) {
    streak++;
    day = dateKey(addDays(new Date(day + "T12:00:00"), -1));
  }

  return streak;
}

export function habitMaxStreak(habit) {
  const createdKey = habitCreatedKey(habit);
  const today = dateKey();

  const days = Object.keys(habit.log)
    .filter((day) => isDateKey(day) && day >= createdKey && day <= today)
    .sort();

  let best = 0;
  let current = 0;
  let previous = null;

  for (const day of days) {
    const expected = previous
      ? dateKey(addDays(new Date(previous + "T12:00:00"), 1))
      : null;

    current = day === expected ? current + 1 : 1;
    best = Math.max(best, current);
    previous = day;
  }

  return best;
}
export function habitCreatedKey(habit) {
  return dateKey(new Date(habit.createdAt || 0));
}

export function toggleTask(id) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  t.done = !t.done;
  t.completedAt = t.done ? Date.now() : null;
  saveState();
  renderView(false);
}

export async function deleteTask(id) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  const ok = await confirmDialog(`Delete the task "${t.title}"?`, "Delete task");
  if (!ok) return;
  state.tasks = state.tasks.filter((x) => x.id !== id);
  saveState();
  renderView(false);
  toast("Task deleted");
}


export function toggleHabitDay(id, day) {
  const h = state.habits.find((x) => x.id === id);
  if (!h || !isDateKey(day)) return;

  // Prevent changes before creation or after today.
  if (day < habitCreatedKey(h) || day > dateKey()) return;

  if (h.log[day]) {
    delete h.log[day];
  } else {
    h.log[day] = true;
  }

  saveState();
  renderView(false);
}


export async function deleteHabit(id) {
  const h = state.habits.find((x) => x.id === id);
  if (!h) return;
  const ok = await confirmDialog(`Delete the habit "${h.name}" and all of its history?`, "Delete habit");
  if (!ok) return;
  state.habits = state.habits.filter((x) => x.id !== id);
  saveState();
  renderView(false);
  toast("Habit deleted");
}

export async function deleteNote(id) {
  const n = state.notes.find((x) => x.id === id);
  if (!n) return;
  const ok = await confirmDialog(`Delete the note "${n.title || "Untitled"}"?`, "Delete note");
  if (!ok) return;
  state.notes = state.notes.filter((x) => x.id !== id);
  saveState();
  renderView(false);
  toast("Note deleted");
}

export function editTask(task) {
  const isNew = !task;
  const t = task || { title: "", notes: "", priority: "medium", due: "" };

  openFormModal({
    title: isNew ? "New task" : "Edit task",
    submitLabel: isNew ? "Add task" : "Save changes",
    body: `
      <label class="field"><span>Title</span>
        <input class="input" name="title" maxlength="200" required value="${esc(t.title)}" placeholder="What needs doing?">
      </label>
      <div class="form-row">
        <label class="field"><span>Priority</span>
          <select class="select" name="priority">
            <option value="low"${t.priority === "low" ? " selected" : ""}>Low</option>
            <option value="medium"${t.priority === "medium" ? " selected" : ""}>Medium</option>
            <option value="high"${t.priority === "high" ? " selected" : ""}>High</option>
          </select>
        </label>
        <label class="field"><span>Due date</span>
          <input class="input" type="date" name="due" value="${esc(t.due || "")}">
        </label>
      </div>
      <label class="field"><span>Notes</span>
        <textarea class="textarea" name="notes" rows="3" placeholder="Optional details">${esc(t.notes || "")}</textarea>
      </label>`,
    onDelete: isNew ? null : (close) => { close(); deleteTask(t.id); },
    onSubmit: (data, close) => {
      const title = (data.title || "").trim();
      if (!title) { toast("A title is required.", "error"); return; }
      if (isNew) {
        state.tasks.unshift({
          id: uid(),
          title: title.slice(0, 200),
          notes: (data.notes || "").slice(0, 2000),
          priority: data.priority || "medium",
          due: isDateKey(data.due) ? data.due : "",
          done: false,
          createdAt: Date.now(),
          completedAt: null
        });
        toast("Task added", "success");
      } else {
        t.title = title.slice(0, 200);
        t.notes = (data.notes || "").slice(0, 2000);
        t.priority = data.priority || "medium";
        t.due = isDateKey(data.due) ? data.due : "";
        toast("Task updated", "success");
      }
      saveState();
      close();
      renderView(false);
    }
  });
}

export function editNote(note) {
  const isNew = !note;
  const n = note || { title: "", body: "" };

  openFormModal({
    title: isNew ? "New note" : "Edit note",
    submitLabel: isNew ? "Create note" : "Save note",
    body: `
      <label class="field"><span>Title</span>
        <input class="input" name="title" maxlength="120" value="${esc(n.title)}" placeholder="Note title">
      </label>
      <label class="field"><span>Content</span>
        <textarea class="textarea" name="body" rows="9" placeholder="Write something…">${esc(n.body)}</textarea>
      </label>`,
    onDelete: isNew ? null : (close) => { close(); deleteNote(n.id); },
    onSubmit: (data, close) => {
      const title = (data.title || "").trim();
      const body = data.body || "";
      if (!title && !body.trim()) { toast("Write something first.", "error"); return; }
      if (isNew) {
        state.notes.unshift({
          id: uid(),
          title: title.slice(0, 120),
          body: body.slice(0, 20000),
          createdAt: Date.now(),
          updatedAt: Date.now()
        });
        toast("Note created", "success");
      } else {
        n.title = title.slice(0, 120);
        n.body = body.slice(0, 20000);
        n.updatedAt = Date.now();
        toast("Note saved", "success");
      }
      saveState();
      close();
      renderView(false);
    }
  });
}

export function saveQuickNote() {
  const el = $("#quick-note");
  if (!el) return;
  const text = el.value.trim();
  if (!text) { toast("Nothing to save yet.", "error"); return; }
  const lines = text.split("\n");
  const title = (lines[0] || "Quick note").slice(0, 120);
  state.notes.unshift({
    id: uid(),
    title,
    body: text.slice(0, 20000),
    createdAt: Date.now(),
    updatedAt: Date.now()
  });
  saveState();
  el.value = "";
  toast("Saved to notes", "success");
}

export function exportData() {
  try {
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (state.settings.appName || APP_NAME).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "daylight";
    a.href = url;
    a.download = `${slug}-backup-${dateKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast("Backup downloaded", "success");
  } catch (e) {
    console.warn(e);
    toast("Export failed.", "error");
  }
}

export function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    let parsed;
    try { parsed = JSON.parse(String(reader.result)); }
    catch (e) { toast("That file isn't valid JSON.", "error"); return; }

    if (!isObj(parsed)) { toast("That file isn't a Daylight backup.", "error"); return; }
    const hasKnownShape =
      Array.isArray(parsed.tasks) || Array.isArray(parsed.habits) ||
      Array.isArray(parsed.notes) || Array.isArray(parsed.sessions) || isObj(parsed.settings);

    if (!hasKnownShape) { toast("That file isn't a Daylight backup.", "error"); return; }

    confirmDialog(
      "Importing will replace all tasks, habits, notes, focus sessions and settings currently in this browser. Continue?",
      "Import & replace"
    ).then((ok) => {
      if (!ok) return;
      setState(normalizeState(parsed));
      saveState();
      applyTheme();
      timer.cycle = 0;
      resetTimer();
      renderView(false);
      updateNavActive();
      toast("Data imported successfully", "success");
    });
  };
  reader.onerror = () => toast("Could not read that file.", "error");
  reader.readAsText(file);
}

export async function resetAllData() {
  const ok = await confirmDialog(
    "This permanently deletes every task, habit, note, focus session and setting stored in this browser. This cannot be undone.",
    "Reset everything"
  );
  if (!ok) return;
  setState(defaultState());
  saveState();
  applyTheme();
  timer.cycle = 0;
  resetTimer();
  renderView(false);
  updateNavActive();
  toast("All data has been reset");
}
//navegacion de habits en racha

export function changeHabitMonth(offset) {
  const currentKey = ui.habitMonth || dateKey();
  const [year, month] = currentKey.split("-").map(Number);

  const nextDate = new Date(year, month - 1 + offset, 1);
  const now = new Date();
  const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  if (nextDate > currentMonth) return;

  ui.habitMonth = [
    nextDate.getFullYear(),
    String(nextDate.getMonth() + 1).padStart(2, "0")
  ].join("-");

  renderView(false);
}
