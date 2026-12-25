import assert from "node:assert/strict";
import { test } from "node:test";
import { convert, docsRef, loadPages, pages } from "../scripts/pull-docs.mjs";

const release = (tag, day, prerelease = false) => ({ tag, date: `2027-01-${day}T00:00:00Z`, prerelease });

test("the docs follow the release that leads the Releases page", () => {
  assert.equal(docsRef([release("v0.2.0-alpha.1", "03", true), release("v0.1.0", "02")], {}), "v0.1.0");
  assert.equal(docsRef([release("v0.1.0-alpha.1", "01", true), release("v0.1.0-alpha.2", "02", true)], {}), "v0.1.0-alpha.2");
});

test("the docs come from main while there is no release or no list", () => {
  assert.equal(docsRef([], {}), "main");
  assert.equal(docsRef(null, {}), "main");
});

test("LYRACORE_DOCS_REF wins over the release", () => {
  assert.equal(docsRef([release("v0.1.0", "02")], { LYRACORE_DOCS_REF: "release/0.1" }), "release/0.1");
});

test("a tag that lacks a page gives way to main for every page, and a chosen ref does not", async () => {
  const fetch = async (url) => (url.includes("/v0.1.0/") && url.endsWith("lan-play.md") ? new Response("", { status: 404 }) : new Response(url));
  const { ref, texts } = await loadPages("v0.1.0", { fallback: true, fetch, warn: () => {} });
  assert.equal(ref, "main");
  assert.equal(texts.length, pages.length);
  assert.ok(texts.every((url) => url.includes("/LyraCore/main/")));
  await assert.rejects(loadPages("v0.1.0", { fetch }), /lan-play\.md at v0\.1\.0: HTTP 404/);
});

test("links to GitHub stay at the page's version, and an edit starts from main", () => {
  const page = pages.find(({ slug }) => slug === "quickstart-release");
  const text = convert("# Run it\n\nFirst. [Limits](./release-notes-0.1.md#limits) and [Windows](./windows.md).", page, "v0.1.0");
  assert.match(text, /LyraCore\/blob\/v0\.1\.0\/docs\/release-notes-0\.1\.md#limits/);
  assert.match(text, /\]\(\/docs\/windows\/\)/);
  assert.match(text, /editUrl: .*\/edit\/main\/docs\/quickstart-release\.md/);
});

test("an optional page may be missing, and links to it then go to GitHub", async () => {
  const fetch = async (url) => (url.endsWith("/docs/commands.md") ? new Response("", { status: 404 }) : new Response(url));
  const { ref, texts } = await loadPages("main", { fetch });
  assert.equal(ref, "main");
  assert.deepEqual(pages.filter((_, at) => texts[at] === null).map(({ slug }) => slug), ["commands"]);

  const page = pages.find(({ slug }) => slug === "quickstart-release");
  const markdown = "# Run it\n\nFirst. [Speed](./commands.md#speed).";
  assert.match(convert(markdown, page, "v0.1.0"), /\]\(\/docs\/commands\/#speed\)/);
  const published = pages.filter(({ slug }) => slug !== "commands");
  assert.match(convert(markdown, page, "v0.1.0", published), /LyraCore\/blob\/v0\.1\.0\/docs\/commands\.md#speed/);
});

test("an optional page that GitHub fails to serve is an error, not a missing page", async () => {
  const fetch = async (url) => (url.endsWith("/docs/commands.md") ? new Response("", { status: 503 }) : new Response(url));
  await assert.rejects(loadPages("main", { fetch }), /commands\.md at main: HTTP 503/);
});
