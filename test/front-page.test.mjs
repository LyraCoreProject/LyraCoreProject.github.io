// Builds the front page and the page of 0.2 before and after GitHub has 0.2, and reads the words that depend on it.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { build } from "astro";

const root = resolve(".");
const { text } = JSON.parse(readFileSync("src/copy/transfusion.json", "utf8"));
const pages = {};
let folder;

/** The page's text from one heading to the next. */
const section = (html, id) => html.split(`id="${id}"`)[1].split("<h2")[0].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

/** Only these two pages, from a copy of the sources, so that the real releases.json stays as it is. */
async function site02(name, releases) {
  const site = join(folder, name);
  cpSync("src", join(site, "src"), { recursive: true, filter: (path) => !/^src\/(pages\/(?!index\.astro$|releases$|releases\/0\.2\.astro$)|content\/docs\/docs)/.test(path) });
  writeFileSync(join(site, "src/content/releases.json"), readFileSync(`test/fixtures/${releases}`));
  writeFileSync(join(site, "src/content/milestones.json"), JSON.stringify({ at: null, milestones: null }));
  process.chdir(site);
  try {
    await build({ root: site, configFile: false, site: "https://example.org", logLevel: "error" });
  } finally {
    process.chdir(root);
  }
  return { front: readFileSync(join(site, "dist/index.html"), "utf8"), release: readFileSync(join(site, "dist/releases/0.2/index.html"), "utf8") };
}

before(async () => {
  // Inside the repository, because the sources look for node_modules above them.
  mkdirSync("node_modules/.cache", { recursive: true });
  folder = mkdtempSync(resolve("node_modules/.cache/front-page-"));
  pages.soon = await site02("soon", "releases.json");
  pages.out = await site02("out", "releases-after-0.2.json");
});
after(() => rmSync(folder, { recursive: true, force: true }));

test("without a 0.2 release, the front page tells how 0.1 works", () => {
  const how = section(pages.soon.front, "how-title");
  for (const words of ["One SpacetimeDB process", "Module the game rules, as WASM", "Shard lyracore", "compiled into the Module", "to the Shard on :3000"]) assert.ok(how.includes(words), words);
  assert.match(section(pages.soon.front, "reload-title"), /A few, such as a new table column, still need a restart\. Live reload needs/);
});

test("with a 0.2 release, it tells how 0.2 works, in the words of the copy file", () => {
  const how = section(pages.out.front, "how-title");
  const words = Object.entries(text).filter(([key]) => key.startsWith("how."));
  assert.ok(words.length > 0);
  for (const [key, value] of words) assert.ok(how.includes(value), key);
  assert.doesNotMatch(how, /WASM|Module|Shard/);
  const reload = section(pages.out.front, "reload-title");
  assert.ok(reload.includes(`${text["reload.restart"]} Live reload needs`));
  assert.ok(!reload.includes("a new table column"));
});

test("`lyracore packages watch` is on both pages only with a 0.2 release", () => {
  assert.doesNotMatch(pages.soon.front + pages.soon.release, /packages watch/);
  assert.ok(!pages.soon.release.includes(text["watch.title"]));
  assert.match(section(pages.out.front, "packages-title"), /packages apply # apply scripts and spells on every save lyracore packages watch/);
  const headings = [...pages.out.release.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(([, heading]) => heading);
  const at = headings.indexOf(text["watch.title"]);
  assert.deepEqual(headings.slice(at - 1, at + 2), [text["numbers.title"], text["watch.title"], text["stayed.title"]]);
  for (const words of ["<code>lyracore packages watch</code>", text["watch.note"]]) assert.ok(pages.out.release.includes(words), words);
});
