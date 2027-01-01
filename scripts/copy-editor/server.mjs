// Write on the page: with `npm run dev`, the texts of src/copy/transfusion.json can be changed where they
// stand, with the Edit button. This is the half that saves them. It writes two things only: that file, and
// the folder .copy-history/ with its history and the state of the switch "After release". It exists in the local development server; `npm run build` adds nothing.
//
//   GET  /__copy                 the copy as it is now
//   GET  /__copy?history=<key>   the draft and the earlier wordings of one text
//   POST /__copy                 one change: { op: "set" | "hide" | "add" | "remove" | "note" | "release", ... }
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const snapshotEvery = 10 * 60_000;
const longest = 4000;

class Refused extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}

const clean = (value) => {
  if (typeof value !== "string") throw new Refused(400, "The text is missing.");
  if (value.length > longest) throw new Refused(413, `The text is longer than ${longest} characters.`);
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
};

export function createStore(root) {
  const file = resolve(root, "src/copy/transfusion.json");
  const history = resolve(root, ".copy-history");
  const draftFile = resolve(history, "draft.json");
  const log = resolve(history, "changes.jsonl");

  const read = (path = file) => JSON.parse(readFileSync(path, "utf8"));
  const write = (path, value) => {
    writeFileSync(`${path}.new`, JSON.stringify(value, null, 2) + "\n");
    renameSync(`${path}.new`, path);
  };
  const own = (object, key) => typeof key === "string" && Object.hasOwn(object, key);

  // The draft is the first wording of each text. Texts that are added later join it.
  mkdirSync(history, { recursive: true });
  const draft = existsSync(draftFile) ? read(draftFile) : { text: {} };
  draft.text = { ...read().text, ...draft.text };
  write(draftFile, draft);

  const keep = () => {
    const last = readdirSync(history).filter((name) => name.startsWith("copy-")).sort().at(-1);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const time = last && Date.parse(last.slice(5, -5).replace(/T(\d\d)-(\d\d)-(\d\d)-(\d+)Z/, "T$1:$2:$3.$4Z"));
    if (!time || Date.now() - time > snapshotEvery) copyFileSync(file, resolve(history, `copy-${stamp}.json`));
  };

  const change = (body) => {
    const copy = read();
    const { op, key, list, section } = body;
    if (op === "release") {
      const flag = resolve(history, "after-release");
      if (body.after === true) writeFileSync(flag, "");
      else rmSync(flag, { force: true });
      return copy;
    }
    const entry = { at: new Date().toISOString(), op };
    if (op === "set") {
      if (!own(copy.text, key)) throw new Refused(400, "The copy file has no text with this key.");
      const to = clean(body.to);
      const now = copy.text[key];
      if (now === to) return copy;
      if (now !== clean(body.from)) throw new Refused(409, "This text was changed in the file.", { now });
      copy.text[key] = to;
      Object.assign(entry, { key, from: now, to, session: String(body.session ?? "").slice(0, 64) });
    } else if (op === "note") {
      if (!own(copy.text, key)) throw new Refused(400, "The copy file has no text with this key.");
      const to = clean(body.to);
      Object.assign(entry, { key, from: copy.notes[key] ?? "", to });
      if (to) copy.notes[key] = to;
      else delete copy.notes[key];
    } else if (op === "hide") {
      if (typeof section !== "string" || !/^[a-z]{1,20}$/.test(section) || !Object.keys(copy.text).some((name) => name.startsWith(`${section}.`)))
        throw new Refused(400, "The page has no section with this name.");
      copy.hidden = copy.hidden.filter((name) => name !== section);
      if (body.hidden === true) copy.hidden.push(section);
      Object.assign(entry, { section, hidden: body.hidden === true });
    } else if (op === "add") {
      if (!own(copy.lists, list)) throw new Refused(400, "The copy file has no list with this name.");
      const taken = new Set([...Object.keys(copy.text), ...Object.keys(read(draftFile).text)]);
      let number = 1;
      while (taken.has(`${list}.new${number}`)) number += 1;
      const id = `new${number}`;
      const at = copy.lists[list].indexOf(body.after);
      copy.lists[list].splice(at < 0 ? copy.lists[list].length : at + 1, 0, id);
      copy.text[`${list}.${id}`] = "";
      Object.assign(entry, { list, id });
      entry.created = id;
    } else if (op === "remove") {
      if (!own(copy.lists, list) || !copy.lists[list].includes(body.id)) throw new Refused(400, "The list does not have this item.");
      if (copy.lists[list].length === 1) throw new Refused(400, "The last item stays. Hide the section instead.");
      // The text stays in the file, so that the item can come back.
      Object.assign(entry, { list, id: body.id, at_position: copy.lists[list].indexOf(body.id) });
      copy.lists[list] = copy.lists[list].filter((id) => id !== body.id);
    } else if (op === "return") {
      if (!own(copy.lists, list) || !own(copy.text, `${list}.${body.id}`) || copy.lists[list].includes(body.id)) throw new Refused(400, "This item cannot come back.");
      copy.lists[list].splice(Math.max(0, Number(body.position) || 0), 0, body.id);
      Object.assign(entry, { list, id: body.id });
    } else throw new Refused(400, "Unknown change.");
    keep();
    write(file, copy);
    appendFileSync(log, JSON.stringify(entry) + "\n");
    return copy;
  };

  // One wording for each time that somebody wrote in the text, newest first.
  const wordings = (key) => {
    const now = read().text;
    if (!own(now, key)) throw new Refused(400, "The copy file has no text with this key.");
    const lines = existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
    const sessions = new Map();
    for (const line of lines) if (line.op === "set" && line.key === key) sessions.set(line.session || line.at, { at: line.at, text: line.to });
    const seen = new Set([now[key]]);
    const earlier = [...sessions.values()].reverse().filter(({ text }) => !seen.has(text) && seen.add(text)).slice(0, 12);
    return { draft: read(draftFile).text[key] ?? "", earlier };
  };

  return { read, change, wordings };
}

/** Only the page itself may ask: the same host, the same origin, and a host that is this machine. */
export const fromThePage = ({ headers, method }) => {
  const host = headers.host ?? "";
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return false;
  if (headers["sec-fetch-site"] && headers["sec-fetch-site"] !== "same-origin") return false;
  if (method === "GET") return !headers.origin || headers.origin === `http://${host}`;
  return headers.origin === `http://${host}` && /^application\/json\b/.test(headers["content-type"] ?? "");
};

export const copyEditor = () => ({
  name: "copy-editor",
  hooks: {
    "astro:config:setup": ({ command, injectScript }) => {
      if (command === "dev") injectScript("page", 'import "/scripts/copy-editor/page.ts";');
    },
    "astro:server:setup": ({ server }) => {
      const store = createStore(server.config.root);
      server.middlewares.use("/__copy", async (request, response) => {
        const answer = (status, body) => {
          response.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
          response.end(JSON.stringify(body));
        };
        try {
          if (!fromThePage(request)) throw new Refused(403, "Only the page itself may use this.");
          if (request.method === "GET") {
            const key = new URL(request.url, "http://localhost").searchParams.get("history");
            return answer(200, key === null ? store.read() : store.wordings(key));
          }
          if (request.method !== "POST") throw new Refused(405, "Use GET or POST.");
          let body = "";
          for await (const part of request) {
            body += part;
            if (body.length > 20_000) throw new Refused(413, "The change is too large.");
          }
          let change;
          try { change = JSON.parse(body); } catch { throw new Refused(400, "The change is not JSON."); }
          if (change === null || typeof change !== "object") throw new Refused(400, "The change is not an object.");
          answer(200, store.change(change));
        } catch (error) {
          answer(error.status ?? 500, { error: error.status ? error.message : `The file could not be written: ${error.message}`, ...error.extra });
        }
      });
    },
  },
});
