import assert from "node:assert/strict";
import { test } from "node:test";
import { loadReleases } from "../scripts/pull-releases.mjs";
import { installable, opening, order, pageNotes, releasesOf, slugOf } from "../src/lib/release-notes.ts";

const fromApi = (over = {}) => ({
  tag_name: "v0.1.0", name: "LyraCore 0.1.0", published_at: "2027-01-15T12:00:00Z", prerelease: false,
  draft: false, html_url: "https://example.org/v0.1.0", body: "Notes", assets: [], ...over,
});
const answer = (body, status = 200) => new Response(JSON.stringify(body), { status });
const load = (fetch, env = {}) => loadReleases({ env, fetch, warn: () => {} });

test("GitHub's list is used, without drafts, and the token is sent only to GitHub", async () => {
  const seen = [];
  const { releases } = await load(async (url, { headers }) => {
    seen.push([url, headers.authorization]);
    return answer([fromApi({ name: null, body: null }), fromApi({ draft: true, published_at: null })]);
  }, { GITHUB_TOKEN: "t" });
  assert.equal(releases.length, 1);
  assert.equal(releases[0].name, "v0.1.0");
  assert.equal(releases[0].notes, "");
  assert.equal(seen[0][1], "Bearer t");
});

test("more than one page of releases is read", async () => {
  const { releases } = await load(async (url) =>
    answer(url.endsWith("page=1") ? Array.from({ length: 100 }, () => fromApi()) : [fromApi()]));
  assert.equal(releases.length, 101);
});

test("an empty list from GitHub is an answer, not a failure", async () => {
  assert.deepEqual((await load(async () => answer([]))).releases, []);
});

for (const [name, fail] of [
  ["rate-limited", () => answer({ message: "API rate limit exceeded" }, 403)],
  ["unreachable", () => { throw new TypeError("fetch failed"); }],
]) {
  test(`when GitHub is ${name}, the live site's list is used`, async () => {
    const kept = [{ tag: "v0.1.0" }];
    const { releases } = await load(async (url, { headers }) => {
      if (url.includes("api.github.com")) return fail();
      assert.equal(headers.authorization, undefined);
      return answer({ releases: kept });
    }, { GITHUB_TOKEN: "t" });
    assert.deepEqual(releases, kept);
  });
  test(`when GitHub is ${name} and the live site has no list, there is none rather than an empty one`, async () => {
    assert.equal((await load(async (url) => (url.includes("api.github.com") ? fail() : answer({}, 404)))).releases, null);
    assert.equal((await load(async (url) => (url.includes("api.github.com") ? fail() : answer({ releases: null })))).releases, null);
  });
}

test("the newest full release leads, and a pre-release only until there is one", () => {
  const at = (day, prerelease) => ({ date: new Date(`2027-01-${day}`), prerelease });
  const [old, full, newer] = [at("01", true), at("02", false), at("03", true)];
  assert.deepEqual(order([old, newer, full]), { lead: full, others: [newer, old] });
  assert.deepEqual(order([old, newer]), { lead: newer, others: [old] });
  assert.deepEqual(order([]), { lead: undefined, others: [] });
});

test("the notes' own title goes, and comments in code are not headings", () => {
  assert.equal(pageNotes("# LyraCore 0.1 release notes (alpha)\n\nText\n\n```sh\n# not a heading\n```"), "Text\n\n```sh\n# not a heading\n```");
  assert.equal(pageNotes("# Highlights\n\n## More"), "## Highlights\n\n## More");
});

test("long notes open up to their first heading, short ones are whole", () => {
  assert.deepEqual(opening("Hello\n\n## Fixed\n\n- One"), { text: "Hello\n\n### Fixed\n\n- One", whole: true });
  assert.deepEqual(opening(`Hello\n\n## Fixed\n\n${"word ".repeat(400)}`), { text: "Hello", whole: false });
  assert.deepEqual(opening(`## Fixed\n\n${"word ".repeat(400)}`), { text: "", whole: false });
});

test("install commands appear only for a release with the archive install.sh downloads", () => {
  const assets = [{ name: "lyracore-0.1.0-alpha.2-linux-x86_64.tar.gz" }];
  assert.equal(installable({ tag: "v0.1.0-alpha.2", assets }), "0.1.0-alpha.2");
  assert.equal(installable({ tag: "v0.1.0", assets }), undefined);
  assert.equal(installable({ tag: "nightly", assets }), undefined);
  assert.equal(slugOf("a/b c"), "a-b-c");
});

test("a version is out with its first full release that can be installed", () => {
  const made = (tag, day, over = {}) => ({
    tag, date: new Date(`2027-02-${day}`), prerelease: false,
    assets: [{ name: `lyracore-${tag.slice(1)}-linux-x86_64.tar.gz`, size: 1, url: "" }], ...over,
  });
  const before = [made("v0.1.3", "01"), made("v0.2.0-beta.1", "02", { prerelease: true }), made("v0.20.0", "03"), made("v0.2.0", "04", { assets: [] })];
  assert.deepEqual(releasesOf("0.2", before), []);
  const [first, patch] = [made("v0.2.0", "05"), made("v0.2.1", "06")];
  assert.deepEqual(releasesOf("0.2", [first, ...before.slice(0, 3), patch]), [patch, first]);
});
