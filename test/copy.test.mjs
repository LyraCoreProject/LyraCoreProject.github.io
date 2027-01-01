import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { copyEditor, createStore, fromThePage } from "../scripts/copy-editor/server.mjs";
import { toMarkup } from "../src/lib/marks.ts";

const site = () => {
  const root = mkdtempSync(join(tmpdir(), "copy-"));
  mkdirSync(join(root, "src/copy"), { recursive: true });
  const file = join(root, "src/copy/transfusion.json");
  writeFileSync(file, JSON.stringify({ text: { "hero.line": "Draft", "method.a": "One" }, lists: { method: ["a"] }, hidden: [], notes: {} }));
  return { root, store: createStore(root), saved: () => JSON.parse(readFileSync(file, "utf8")) };
};

test("a text is saved, and its earlier wordings are kept", () => {
  const { store, saved } = site();
  store.change({ op: "set", key: "hero.line", from: "Draft", to: "Second", session: "1" });
  store.change({ op: "set", key: "hero.line", from: "Second", to: "Third", session: "2" });
  assert.equal(saved().text["hero.line"], "Third");
  assert.deepEqual([store.wordings("hero.line").draft, store.wordings("hero.line").earlier.map(({ text }) => text)], ["Draft", ["Second"]]);
});

test("a text that changed in the file is not overwritten, and only known texts are written", () => {
  const { store, saved } = site();
  const before = saved();
  assert.throws(() => store.change({ op: "set", key: "hero.line", from: "Old", to: "New" }), { status: 409 });
  for (const key of ["other", "__proto__", undefined]) assert.throws(() => store.change({ op: "set", key, from: "", to: "New" }), { status: 400 });
  assert.throws(() => store.change({ op: "hide", section: "../x", hidden: true }), { status: 400 });
  assert.deepEqual(saved(), before);
});

test("the switch for the time after the Release leaves the copy alone", () => {
  const { store, saved, root } = site();
  const before = saved();
  const flag = join(root, ".copy-history/after-release");
  for (const after of [true, true, false, false]) {
    store.change({ op: "release", after });
    assert.equal(existsSync(flag), after);
  }
  assert.deepEqual(saved(), before);
});

test("only the page itself may save", () => {
  const good = { host: "localhost:4321", origin: "http://localhost:4321", "content-type": "application/json" };
  const ask = (over) => fromThePage({ method: "POST", headers: { ...good, ...over } });
  assert.ok(ask({}));
  for (const over of [{ origin: undefined }, { origin: "https://example.org" }, { host: "example.org" }, { "content-type": "text/plain" }, { "sec-fetch-site": "cross-site" }])
    assert.ok(!ask(over), JSON.stringify(over));
});

test("a build gets nothing of the editor", () => {
  const added = [];
  const setup = copyEditor().hooks["astro:config:setup"];
  setup({ command: "build", injectScript: (...script) => added.push(script) });
  assert.equal(added.length, 0);
  setup({ command: "dev", injectScript: (...script) => added.push(script) });
  assert.equal(added.length, 1);
});

test("the copy's marks become markup, and markup in the copy stays text", () => {
  assert.equal(toMarkup("**4×** `a*b` [x](/y)"), '<strong>4×</strong> <code>a*b</code> <a href="/y">x</a>');
  assert.equal(toMarkup("<b>1 ms</b> [x](javascript:1)"), "&lt;b&gt;1\u00a0ms&lt;/b&gt; [x](javascript:1)");
});
