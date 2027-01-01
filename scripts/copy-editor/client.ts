// Write on the page. Every element with data-text shows one text of the copy file. With the switch on,
// it can be changed where it stands, and the change is saved a moment after the typing stops.
import { toMarkup } from "../../src/lib/marks";
import "./editor.css";

interface Copy { text: Record<string, string>; lists: Record<string, string[]>; hidden: string[]; notes: Record<string, string> }
interface Pending { from: string; to: string; session: string }

const pause = 700;
const stored = {
  get: <T,>(area: Storage, name: string, otherwise: T): T => {
    try { return JSON.parse(area.getItem(name) ?? "") as T; } catch { return otherwise; }
  },
  set: (area: Storage, name: string, value: unknown) => {
    try { area.setItem(name, JSON.stringify(value)); return true; } catch { return false; }
  },
};

let copy: Copy = { text: {}, lists: {}, hidden: [], notes: {} };
/** What was typed and is not in the file yet. It is in this browser until the file has it. */
const pending = new Map<string, Pending>(Object.entries(stored.get<Record<string, Pending>>(localStorage, "copy:pending", {})));
const conflicts = new Map<string, string>();
let editing = stored.get(sessionStorage, "copy:editing", false);
let root: HTMLElement | undefined;
let focused: HTMLElement | undefined;
let session = "";
let afterSync: () => void = () => {};

// ---------------------------------------------------------------- text <-> page

const plain = (text: string) => text.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();

/** The text of an element with its marks written out. Everything else that a browser puts in is dropped. */
function source(element: Node): string {
  let text = "";
  for (const node of element.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) text += node.nodeValue;
    else if (node instanceof HTMLElement) {
      const inner = source(node);
      if (!inner) continue;
      if (node.matches("b, strong")) text += `**${inner}**`;
      else if (node.matches("code")) text += `\`${inner}\``;
      else if (node.matches("a")) text += `[${inner}](${node.getAttribute("href")})`;
      else if (node.matches("br")) text += " ";
      else text += inner;
    }
  }
  return text;
}
const written = (element: HTMLElement) => plain(source(element));
const current = (key: string) => pending.get(key)?.to ?? copy.text[key] ?? "";
const all = <T extends HTMLElement>(selector: string) => [...(root?.querySelectorAll<T>(selector) ?? [])];
const texts = (key?: string) => all("[data-text]").filter((element) => !key || element.dataset.text === key);

function show(key: string, except?: HTMLElement) {
  for (const element of texts(key)) {
    if (element === except) continue;
    const markup = toMarkup(current(key));
    if (written(element) !== current(key) || (element !== focused && element.innerHTML !== markup)) element.innerHTML = markup;
  }
}

/** Makes the page agree with the copy: texts, list items, hidden sections, bars, marks of notes. */
function sync() {
  if (!root) return;
  for (const list of all("[data-list]")) {
    const name = list.dataset.list!;
    const model = list.querySelector<HTMLElement>("[data-item]")!;
    const items = new Map(all("[data-item]").filter((item) => item.parentElement === list).map((item) => [item.dataset.item!, item]));
    const wanted = copy.lists[name];
    for (const [id, item] of items) if (!wanted.includes(id)) item.remove();
    wanted.forEach((id, at) => {
      let item = items.get(id);
      if (!item) {
        item = model.cloneNode(true) as HTMLElement;
        item.dataset.item = id;
        item.querySelector<HTMLElement>("[data-text]")!.dataset.text = `${name}.${id}`;
      }
      // An item named after a section goes with it.
      const off = copy.hidden.includes(id);
      item.toggleAttribute("data-off", off);
      item.hidden = off && !editing;
      if (list.children[at] !== item) list.insertBefore(item, list.children[at] ?? null);
    });
  }
  for (const key of new Set(texts().map((element) => element.dataset.text!))) show(key, focused?.dataset.text === key ? focused : undefined);
  for (const element of texts()) {
    const field = editing;
    if (field) {
      element.contentEditable = "true";
      element.spellcheck = true;
      element.setAttribute("role", "textbox");
      element.setAttribute("aria-label", `Text ${element.dataset.text}`);
    } else {
      element.removeAttribute("contenteditable");
      element.removeAttribute("spellcheck");
      element.removeAttribute("role");
      element.removeAttribute("aria-label");
    }
    element.toggleAttribute("data-noted", editing && Boolean(copy.notes[element.dataset.text!]));
  }
  for (const link of all("a")) link.draggable = !editing;
  for (const part of all("[data-part]")) {
    const hidden = copy.hidden.includes(part.dataset.part!);
    part.toggleAttribute("data-off", hidden);
    part.hidden = hidden && !editing;
    let button = part.querySelector<HTMLButtonElement>(":scope > .copy-hide");
    if (!editing) button?.remove();
    else {
      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.className = "copy-hide";
        button.addEventListener("click", () => void send({ op: "hide", section: part.dataset.part, hidden: !part.hasAttribute("data-off") }));
        part.append(button);
      }
      button.textContent = hidden ? "Show this section" : "Hide this section";
    }
  }
  if (focused && !focused.isConnected) focused = undefined;
  measure();
  afterSync();
}

/** A pair of bars takes its lengths from the numbers that are written beside it. */
function measure() {
  for (const pair of all("[data-bars]")) {
    const bars = [...pair.querySelectorAll<HTMLElement>("[data-bar]")];
    const sizes = bars.map((bar) => Number.parseFloat(current(bar.dataset.bar!).replace(/,/g, "")) || 0);
    bars.forEach((bar, at) => bar.style.setProperty("--size", String(sizes[at] / (Math.max(...sizes) || 1))));
    const chars = String(Math.max(...bars.map((bar) => current(bar.dataset.bar!).length)));
    for (const each of pair.matches(".bars") ? [pair] : pair.querySelectorAll<HTMLElement>(".bars")) each.style.setProperty("--chars", chars);
  }
}

// ---------------------------------------------------------------- saving

const say = (state: "idle" | "saving" | "saved" | "failed", text: string) => {
  for (const element of document.querySelectorAll<HTMLElement>(".copy-state")) {
    element.dataset.state = state;
    element.textContent = text;
  }
};
const remember = () => stored.set(localStorage, "copy:pending", Object.fromEntries(pending));

async function request(change: Record<string, unknown>): Promise<Copy> {
  let response: Response;
  try {
    response = await fetch("/__copy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(change) });
  } catch {
    throw Object.assign(new Error("the local server does not answer"), { offline: true });
  }
  const answer = await response.json().catch(() => ({ error: `the server answered ${response.status}` }));
  if (!response.ok) throw Object.assign(new Error(answer.error), { status: response.status, now: answer.now });
  return answer;
}

let queue: Promise<unknown> = Promise.resolve();
const timers = new Map<string, number>();
let retry = 0;

const wait = (key: string) => {
  clearTimeout(timers.get(key));
  timers.set(key, window.setTimeout(() => void save(key), pause));
};
const save = (key: string) => {
  clearTimeout(timers.get(key));
  return (queue = queue.then(() => saveNow(key)));
};

async function saveNow(key: string) {
  const change = pending.get(key);
  if (!change || conflicts.has(key)) return;
  say("saving", "Saving…");
  try {
    const saved = await request({ op: "set", key, ...change });
    take(saved);
    const newer = pending.get(key);
    if (newer && newer.to !== change.to) pending.set(key, { ...newer, from: change.to });
    else pending.delete(key);
    remember();
    show(key, focused?.dataset.text === key ? focused : undefined);
    measure();
    if (pending.size === 0) say("saved", "Saved");
    else if (pending.has(key)) wait(key);
  } catch (error) {
    const { status, now, message } = error as Error & { status?: number; now?: string };
    if (status === 409) {
      conflicts.set(key, now ?? "");
      say("failed", "Not saved: this text was changed in the file.");
      const element = focused?.dataset.text === key ? focused : texts(key)[0];
      if (element) openTools(element);
      return;
    }
    const kept = remember();
    say("failed", `Not saved: ${message}. ${kept ? "Your text is kept in this browser." : "This browser cannot keep it: copy your text before you close the page."}`);
    clearTimeout(retry);
    retry = window.setTimeout(() => pending.forEach((_, each) => void save(each)), 3000);
  }
}

/** Takes what the file has now. Text that is not saved yet stays on the page. */
function take(next: Copy) { copy = next; }

async function send(change: Record<string, unknown>) {
  say("saving", "Saving…");
  try {
    take(await request(change));
    sync();
    say("saved", "Saved");
    return true;
  } catch (error) {
    say("failed", `Not saved: ${(error as Error).message}.`);
    return false;
  }
}

function typed(element: HTMLElement) {
  const key = element.dataset.text!;
  const to = written(element);
  const from = pending.get(key)?.from ?? copy.text[key] ?? "";
  if (to === from && !pending.has(key)) return;
  pending.set(key, { from, to, session });
  remember();
  show(key, element);
  measure();
  afterSync();
  place();
  wait(key);
}

// ---------------------------------------------------------------- the small bar under a text

const tools = document.createElement("div");
tools.className = "copy-tools";
tools.hidden = true;
document.body.append(tools);
let toolsFor: HTMLElement | undefined;

const button = (label: string, run: () => void) => {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.addEventListener("click", run);
  return element;
};

function place() {
  if (!toolsFor?.isConnected || tools.hidden) return;
  const box = toolsFor.getBoundingClientRect();
  const width = tools.offsetWidth;
  tools.style.left = `${Math.max(8, Math.min(box.left, document.documentElement.clientWidth - width - 8)) + scrollX}px`;
  tools.style.top = `${box.bottom + 10 + scrollY}px`;
}

function put(element: HTMLElement, text: string) {
  element.innerHTML = toMarkup(text);
  session = crypto.randomUUID();
  typed(element);
  void save(element.dataset.text!);
}

function openTools(element: HTMLElement) {
  toolsFor = element;
  const key = element.dataset.text!;
  const row = document.createElement("div");
  row.className = "copy-row";
  const more = document.createElement("div");
  more.className = "copy-more";

  if (conflicts.has(key)) {
    const now = conflicts.get(key)!;
    const settle = (mine: boolean) => {
      conflicts.delete(key);
      copy.text[key] = now;
      const text = pending.get(key)?.to ?? now;
      pending.delete(key);
      put(element, mine ? text : now);
      remember();
      if (!mine) say("saved", "Saved");
      openTools(element);
    };
    const told = document.createElement("p");
    told.textContent = `The file now says: “${now}”`;
    more.append(told);
    row.append(button("Keep my text", () => settle(true)), button("Take the file’s text", () => settle(false)));
  } else {
    row.append(button("Earlier wordings", async () => {
      more.textContent = "";
      try {
        const answer = await fetch(`/__copy?history=${encodeURIComponent(key)}`);
        if (!answer.ok) throw new Error();
        const { draft, earlier } = (await answer.json()) as { draft: string; earlier: { at: string; text: string }[] };
        const choices = [{ name: "Draft", text: draft }, ...earlier.map(({ at, text }) => ({ name: new Date(at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" }), text }))];
        for (const { name, text } of choices) {
          const same = text === current(key);
          const choice = button("", () => { put(element, text); openTools(element); });
          choice.className = "copy-choice";
          choice.disabled = same;
          const label = document.createElement("b");
          label.textContent = same ? `${name}: the text now` : name;
          const words = document.createElement("span");
          words.textContent = text || "(empty)";
          choice.append(label, words);
          more.append(choice);
        }
      } catch { more.textContent = "The local server does not answer."; }
      place();
    }));
    const noted = copy.notes[key];
    row.append(button(noted ? "Read the note" : "Add a note", () => {
      more.textContent = "";
      const field = document.createElement("textarea");
      field.value = copy.notes[key] ?? "";
      field.rows = 3;
      field.setAttribute("aria-label", "Note on this text");
      field.placeholder = "A note on this text. It does not show on the page.";
      let timer = 0;
      const keep = () => { clearTimeout(timer); if (plain(field.value) !== (copy.notes[key] ?? "")) void send({ op: "note", key, to: field.value }); };
      field.addEventListener("input", () => { clearTimeout(timer); timer = window.setTimeout(keep, pause); });
      field.addEventListener("blur", keep);
      more.append(field);
      field.focus();
      place();
    }));
    const item = element.closest<HTMLElement>("[data-item]");
    const list = item?.parentElement?.dataset.list;
    if (item && list) {
      row.append(button("Add an item", () => void addItem(list, item.dataset.item!)));
      row.append(button("Remove this item", async () => {
        const id = item.dataset.item!;
        const position = copy.lists[list].indexOf(id);
        if (!(await send({ op: "remove", list, id }))) return;
        toolsFor = undefined;
        tools.replaceChildren();
        const undo = document.createElement("div");
        undo.className = "copy-row";
        undo.append("Item removed. ", button("Bring it back", async () => { await send({ op: "return", list, id, position }); closeTools(); }));
        tools.append(undo);
      }));
    }
  }
  const state = document.querySelector<HTMLElement>(".copy-switch .copy-state")!;
  const mirror = document.createElement("span");
  mirror.className = "copy-state";
  mirror.dataset.state = state.dataset.state;
  mirror.textContent = state.textContent;
  row.append(mirror);
  tools.replaceChildren(row, more);
  tools.hidden = false;
  place();
}
function closeTools() { tools.hidden = true; toolsFor = undefined; }

async function addItem(list: string, after: string) {
  const before = new Set(copy.lists[list]);
  if (!(await send({ op: "add", list, after }))) return;
  const id = copy.lists[list].find((each) => !before.has(each));
  texts(`${list}.${id}`)[0]?.focus();
}

// A click in the bar leaves the cursor in the text. The note field is the exception.
tools.addEventListener("mousedown", (event) => { if (!(event.target as HTMLElement).closest("textarea, .copy-more")) event.preventDefault(); });
document.addEventListener("pointerdown", (event) => {
  const at = event.target as HTMLElement;
  if (!tools.hidden && !tools.contains(at) && !at.closest("[data-text]")) closeTools();
});

// ---------------------------------------------------------------- typing

const fieldOf = (event: Event) => (editing ? (event.target as HTMLElement | null)?.closest?.<HTMLElement>("[data-text][contenteditable]") : null);

document.addEventListener("focusin", (event) => {
  const field = fieldOf(event);
  if (!field || field === focused) return;
  focused = field;
  session = crypto.randomUUID();
  openTools(field);
});
document.addEventListener("focusout", (event) => {
  const field = fieldOf(event);
  if (!field || field !== focused) return;
  focused = undefined;
  const key = field.dataset.text!;
  if (pending.has(key)) void save(key);
  show(key);
  release?.();
  release = undefined;
});
document.addEventListener("input", (event) => { const field = fieldOf(event); if (field) typed(field); });
document.addEventListener("beforeinput", (event) => {
  if (!fieldOf(event)) return;
  // Bold is the one format that the copy has. A text is one paragraph.
  if (event.inputType.startsWith("format") && event.inputType !== "formatBold") event.preventDefault();
  if (/^insert(Paragraph|LineBreak)$/.test(event.inputType)) event.preventDefault();
});
const insert = (text: string) => document.execCommand("insertText", false, text.replace(/\s+/g, " "));
document.addEventListener("paste", (event) => {
  if (!fieldOf(event)) return;
  event.preventDefault();
  insert(event.clipboardData?.getData("text/plain") ?? "");
});
document.addEventListener("drop", (event) => { if (fieldOf(event)) event.preventDefault(); });
document.addEventListener("keydown", (event) => {
  const field = fieldOf(event);
  if (!field || event.isComposing) return;
  if (event.key === " " && field.closest("button, summary")) { event.preventDefault(); insert(" "); }
  if (event.key === "Escape") { field.blur(); closeTools(); }
  if (event.key === "Enter") {
    event.preventDefault();
    const item = field.closest<HTMLElement>("[data-item]");
    if (item) void addItem(item.parentElement!.dataset.list!, item.dataset.item!);
    else { field.blur(); closeTools(); }
  }
}, true);
// While somebody edits, a link is text.
for (const kind of ["click", "auxclick"] as const)
  document.addEventListener(kind, (event) => {
    const at = event.target as HTMLElement;
    if (!editing || at.closest(".copy-tools, .copy-switch, .copy-hide, .proto-picker")) return;
    if (at.closest("a, button, summary")) { event.preventDefault(); event.stopPropagation(); }
  }, true);

// ---------------------------------------------------------------- the switch

const control = document.createElement("div");
control.className = "copy-switch";
control.innerHTML = `<span class="copy-state" data-state="idle" role="status"></span><button type="button" role="switch">Edit</button>`;
document.body.append(control);
const toggle = control.querySelector("button")!;
function setEditing(next: boolean) {
  if (!next) { (document.activeElement as HTMLElement | null)?.blur?.(); closeTools(); }
  editing = next;
  stored.set(sessionStorage, "copy:editing", editing);
  toggle.setAttribute("aria-checked", String(editing));
  document.documentElement.toggleAttribute("data-copy-editing", editing);
  sync();
}
toggle.addEventListener("click", () => setEditing(!editing));
addEventListener("resize", place);

// Until 0.2 is out, a second switch shows the site as it will be after the Release, with a made-up release.
const state = document.querySelector<HTMLElement>("[data-release]")?.dataset.release;
if (state === "soon" || state === "sample") {
  const after = document.createElement("button");
  after.type = "button";
  after.setAttribute("role", "switch");
  after.setAttribute("aria-checked", String(state === "sample"));
  after.textContent = "After release";
  after.addEventListener("click", () => void request({ op: "release", after: state === "soon" }).then(() => location.reload(), (error) => say("failed", error.message)));
  toggle.before(after);
}

// ---------------------------------------------------------------- reloads

// Astro reloads the page when a source file changes. While the cursor is in a text, that waits.
let release: (() => void) | undefined;
import.meta.hot?.on("vite:beforeFullReload", () => (focused ? new Promise<void>((done) => { release = done; }) : undefined));

// What a reload cannot wait for, such as a restart of the server, comes back to the same place.
addEventListener("pagehide", () => {
  for (const [key, change] of pending)
    if (!conflicts.has(key)) void fetch("/__copy", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "set", key, ...change }) }).catch(() => {});
  let offset = -1;
  const selection = getSelection();
  if (focused && selection?.rangeCount) {
    const range = selection.getRangeAt(0).cloneRange();
    range.setStart(focused, 0);
    offset = range.toString().length;
  }
  stored.set(sessionStorage, "copy:place", { address: location.pathname, key: focused?.dataset.text, offset, scroll: scrollY });
});
function comeBack() {
  const back = stored.get<{ address: string; key?: string; offset: number; scroll: number } | null>(sessionStorage, "copy:place", null);
  sessionStorage.removeItem("copy:place");
  if (!back || !editing || back.address !== location.pathname) return;
  scrollTo({ top: back.scroll, behavior: "instant" });
  const field = back.key && texts(back.key)[0];
  if (!field) return;
  field.focus({ preventScroll: true });
  let left = back.offset;
  const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.nodeValue!.length;
    if (left <= length) { getSelection()?.collapse(node, Math.max(0, left)); break; }
    left -= length;
  }
}

// Another person or agent may have changed the file while this window was in the background.
addEventListener("focus", async () => {
  try {
    const answer = await fetch("/__copy");
    if (answer.ok) { take(await answer.json()); sync(); }
  } catch { /* The next save says that the server does not answer. */ }
});

let first = true;
/** Makes the texts inside an element editable. */
export function attach(element: HTMLElement, words: Copy, changed: () => void = () => {}) {
  if (first) copy = words;
  focused = undefined;
  closeTools();
  root = element;
  afterSync = changed;
  setEditing(editing);
  if (!first) return;
  first = false;
  comeBack();
  for (const key of pending.keys()) void save(key);
}
