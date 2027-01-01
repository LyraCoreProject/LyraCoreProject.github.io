import assert from "node:assert/strict";
import { test } from "node:test";
import { loadMilestones } from "../scripts/pull-milestones.mjs";
import { titleHtml, toHtml } from "../src/lib/issue-text.ts";
import { count, intoVersions, isVersion, readMilestones, readNeeds, readParts, readWords, tally } from "../src/lib/roadmap.ts";

const answer = (body, status = 200) => new Response(JSON.stringify(body), { status });
const load = (fetch, env = {}) => loadMilestones({ env, fetch, warn: () => {}, now: new Date("2027-01-01T00:00:00Z") });

/** GitHub with these milestones and issues, a hundred to a page. */
const github = (milestones, issues) => async (url) => {
  const page = Number(new URL(url).searchParams.get("page"));
  return answer((url.includes("/milestones?") ? milestones : issues).slice((page - 1) * 100, page * 100));
};
const milestoneFromApi = (number, title, over = {}) => ({
  number, title, description: "Text", state: "open", html_url: `https://example.org/m/${number}`, creator: { login: "someone" }, ...over,
});
const issueFromApi = (number, milestone, over = {}) => ({
  number, title: `Issue ${number}`, body: "Text", state: "open", state_reason: null, labels: [], user: { login: "someone" },
  assignees: [{ login: "someone" }], milestone: { number: milestone }, html_url: `https://example.org/i/${number}`, ...over,
});

test("every milestone gets its own issues, without pull requests or people", async () => {
  const { at, milestones } = await load(github(
    [milestoneFromApi(1, "0.2"), milestoneFromApi(2, "0.1.1", { state: "closed" })],
    [
      issueFromApi(10, 1, { labels: [{ name: "in progress" }, "P1"] }),
      issueFromApi(11, 1, { pull_request: { url: "https://example.org" } }),
      issueFromApi(12, 2, { state: "closed", state_reason: "completed" }),
      issueFromApi(13, 2, { state: "closed", state_reason: "not_planned" }),
    ],
  ));
  assert.equal(at, "2027-01-01T00:00:00.000Z");
  assert.deepEqual(milestones.map(({ title, open, issues }) => [title, open, issues.map(({ number, state }) => [number, state])]), [
    ["0.2", true, [[10, "open"]]],
    ["0.1.1", false, [[12, "done"], [13, "dropped"]]],
  ]);
  assert.deepEqual(milestones[0].issues[0].labels, ["in progress", "P1"]);
  assert.doesNotMatch(JSON.stringify(milestones), /someone/);
});

test("more than 100 issues are read", async () => {
  const { milestones } = await load(github([milestoneFromApi(1, "0.2")], Array.from({ length: 230 }, (_, at) => issueFromApi(at + 1, 1))));
  assert.equal(milestones[0].issues.length, 230);
});

test("missing texts and labels do not stop the build", async () => {
  const { milestones } = await load(github(
    [milestoneFromApi(1, "0.2", { description: null }), milestoneFromApi(2, "Empty")],
    [issueFromApi(10, 1, { title: null, body: null, labels: undefined }), issueFromApi(11, 1, { milestone: null })],
  ));
  const { open: [first, empty] } = readMilestones(milestones);
  assert.deepEqual([first.text, first.summary, first.issues[0].title, first.issues[0].body, first.issues[0].state], ["", "", "#10", "", "open"]);
  assert.deepEqual([empty.issues, empty.parts], [[], []]);
});

test("no milestones is an answer, not a failure", async () => {
  assert.deepEqual((await load(async () => answer([]))).milestones, []);
});

for (const [name, fail] of [
  ["is rate-limited", () => answer({ message: "API rate limit exceeded" }, 403)],
  ["is unreachable", () => { throw new TypeError("fetch failed"); }],
  ["gives the milestones but not the issues", (url) => (url.includes("/milestones?") ? answer([milestoneFromApi(1, "0.2")]) : answer({}, 502))],
  ["gives something other than a list", () => answer({})],
]) {
  test(`when GitHub ${name}, the live site's list is used, with its own time and without the token`, async () => {
    const kept = { at: "2026-12-31T04:17:00.000Z", milestones: [{ title: "0.2" }] };
    const { source, ...got } = await load(async (url, { headers }) => {
      if (url.includes("api.github.com")) {
        assert.equal(headers.authorization, "Bearer t");
        return fail(url);
      }
      assert.equal(headers.authorization, undefined);
      return answer(kept);
    }, { GITHUB_TOKEN: "t" });
    assert.deepEqual(got, kept);
  });
  test(`when GitHub ${name} and the live site has no list, there is none rather than an empty one`, async () => {
    assert.equal((await load(async (url) => (url.includes("api.github.com") ? fail(url) : answer({}, 404)))).milestones, null);
    assert.equal((await load(async (url) => (url.includes("api.github.com") ? fail(url) : answer({ milestones: null })))).milestones, null);
  });
}

const issue = (number, over = {}) => ({ number, title: `Issue ${number}`, body: "", state: "open", labels: [], url: "https://example.org", ...over });
const milestone = (number, title, issues = [], over = {}) => ({ number, title, description: "", open: true, url: "https://example.org", issues, ...over });

test("the fixture's milestones each have an address, in the order of their versions", async () => {
  const { milestones } = await loadMilestones({ env: { LYRACORE_MILESTONES_FILE: "test/fixtures/milestones.json" } });
  const { open, closed } = readMilestones(milestones);
  assert.deepEqual(open.map(({ id, title }) => [id, title]), [["0.1.1", "LyraCore 0.1.1"], ["0.3", "LyraCore 0.3"], ["someday", "Someday"]]);
  assert.deepEqual(closed.map(({ id, issues }) => [id, issues.length]), [["0.1", 1]]);
});

test("titles that make no address, or one that is taken, use the milestone's number", () => {
  const ids = readMilestones([milestone(1, "../.."), milestone(2, "0.2"), milestone(3, "0.2!"), milestone(4, "data.json"), milestone(5, "版本")]).open.map(({ id }) => id);
  assert.deepEqual(ids.sort(), ["0.2", "milestone-1", "milestone-3", "milestone-4", "milestone-5"]);
});

test("0.10 comes after 0.2, and a release's tag finds its milestone", () => {
  assert.deepEqual(readMilestones([milestone(1, "0.10"), milestone(2, "0.2"), milestone(3, "0.1.1")]).open.map(({ id }) => id), ["0.1.1", "0.2", "0.10"]);
  assert.ok(isVersion("v0.2.0", "LyraCore 0.2"));
  assert.ok(isVersion("v0.1.1", "LyraCore 0.1.1"));
  assert.ok(!isVersion("v0.2.0-alpha.1", "LyraCore 0.2"));
  assert.ok(!isVersion("v0.2.1", "LyraCore 0.2"));
});

test("the summary is the first paragraph, together with a name on a line of its own before it", () => {
  const summary = (description) => readMilestones([milestone(1, "0.2", [], { description })]).open[0].summary;
  assert.equal(summary("# Heading\n\nWhat it is.\n\nMore."), "What it is.");
  assert.equal(summary("**Exodus**\n\nWhat it is.\n\nMore."), "**Exodus**\n\nWhat it is.");
  assert.equal(summary("**Exodus** is the name.\n\nMore."), "**Exodus** is the name.");
  assert.equal(summary("**Exodus**"), "**Exodus**");
});

test("a patch version goes under its large version, whether or not that one has a milestone", () => {
  const closed = { open: false };
  const { open, closed: done } = readMilestones([
    milestone(1, "0.1.2", [], closed), milestone(2, "0.1.1", [], closed), milestone(3, "0.2", [], closed), milestone(4, "0.2.x"),
    milestone(5, "0.10"), milestone(6, "0.3"), milestone(7, "0.3.10"), milestone(8, "0.3.2"), milestone(9, "Someday"),
  ]);
  assert.deepEqual(intoVersions([...open, ...done]).map(({ title, main, patches, open }) => [title, main?.open, patches.map(({ id }) => id), open]), [
    ["LyraCore 0.1", undefined, ["0.1.1", "0.1.2"], false],
    ["LyraCore 0.2", false, ["0.2.x"], true],
    ["LyraCore 0.3", true, ["0.3.2", "0.3.10"], true],
    ["LyraCore 0.10", true, [], true],
    ["Someday", true, [], true],
  ]);
  assert.deepEqual(intoVersions([]), []);
});

test("the name and the first sentence come out of the summary", () => {
  assert.deepEqual(readWords("**Transfusion**\n\n0.2 moves them. You can edit them."), { name: "Transfusion", text: "0.2 moves them. You can edit them.", first: "0.2 moves them." });
  assert.deepEqual(readWords("**Transfusion** is the name"), { name: "", text: "**Transfusion** is the name", first: "**Transfusion** is the name" });
  assert.deepEqual(readWords("**Transfusion**"), { name: "Transfusion", text: "", first: "" });
  assert.deepEqual(readWords(""), { name: "", text: "", first: "" });
});

test("a version that has not begun shows only how many issues it has", () => {
  const text = (...issues) => tally(readMilestones([milestone(1, "0.2", issues)]).open[0]).text;
  const done = { state: "done" };
  assert.equal(text(), "No issues yet");
  assert.equal(text(issue(1)), "1 issue");
  assert.equal(text(issue(1), issue(2, { labels: ["in progress"] })), "0 of 2 issues done");
  assert.equal(text(issue(1, done), issue(2)), "1 of 2 issues done");
  assert.equal(text(issue(1, done), issue(2, done), issue(3, { state: "dropped" })), "2 issues done");
});

test("the parts come from the description, and issues in none of them come last", () => {
  const description = "What it is.\n\n- First: things: #1-#3, #9\n* Second: #3–#5\n- Nothing in it: #70\n- A point without issues\n";
  assert.equal(readParts(description).text, "What it is.\n\n- A point without issues");
  const [{ parts }] = readMilestones([milestone(1, "0.2", [9, 7, 4, 3, 1].map((number) => issue(number)), { description })]).open;
  assert.deepEqual(parts.map(({ name, issues }) => [name, issues.map(({ number }) => number)]), [["First: things", [1, 3, 9]], ["Second", [4]], ["Other issues", [7]]]);
});

test("without parts there is one list", () => {
  const [{ parts }] = readMilestones([milestone(1, "0.2", [issue(1)])]).open;
  assert.deepEqual(parts.map(({ name, issues }) => [name, issues.length]), [["", 1]]);
});

test("an issue is ready when it is labelled so and nothing in the milestone comes before it", () => {
  const ready = { labels: ["ready-for-agent"] };
  const [{ issues }] = readMilestones([milestone(1, "0.2", [
    issue(1, { state: "done", labels: ["in progress"] }),
    issue(2, { ...ready, body: "Text\n\n## Needs first\n\n- #1\n- #400\n" }),
    issue(3, { ...ready, body: "## Needs first\n- #2\n- #1\n\n## After\n\nMore" }),
    issue(4, { labels: ["help wanted", "in progress"] }),
    issue(5, { labels: ["help wanted"] }),
    issue(6, { ...ready, state: "dropped" }),
    issue(7),
  ])]).open;
  assert.deepEqual(issues.map(({ state }) => state), ["done", "ready", "open", "progress", "ready", "open"]);
  assert.deepEqual([issues[2].waits, issues[2].body], [1, "## After\n\nMore"]);
  assert.deepEqual(issues[1].needs[1], { number: 400, title: undefined, done: undefined });
  assert.equal(count(issues, "ready"), 2);
});

test("a section that is more than a list of numbers stays in the text", () => {
  const body = "Text\n\n## Needs first\n\nA decision, see #12.";
  assert.deepEqual(readNeeds(body), { text: body, needs: [] });
  assert.deepEqual(readNeeds("Text"), { text: "Text", needs: [] });
});

test("an issue cannot bring HTML, scripts, pictures or other addresses into the page", () => {
  const html = toHtml([
    "<script>alert(1)</script>", "a <img src=x onerror=alert(1)> b <!-- hidden -->", "<!-- hidden -->",
    "[a](javascript:alert(1)) [b](data:text/html,x) ![shot](https://example.org/x.png)", "[c](https://example.org/\"onclick=x)", "`<b>`",
  ].join("\n\n"), { base: "https://github.com/a/b/issues/1" });
  assert.doesNotMatch(html, /<script|<img|onerror|hidden|href="(javascript|data)|"onclick/);
  assert.match(html, /shot/);
  assert.match(html, /<code>&lt;b&gt;<\/code>/);
  assert.equal(titleHtml("<b> `a<b` & \"c\""), "&lt;b&gt; <code>a&lt;b</code> &amp; &quot;c&quot;");
});

test("links in an issue work from the site, and names are left out", () => {
  const html = toHtml("#12 and [#13](../pull/13), not a#14 or `#15`. Thanks @some-one, at `@event`, me@example.org.", { base: "https://github.com/a/b/issues/1" });
  assert.match(html, /<a href="https:\/\/github\.com\/LyraCoreProject\/LyraCore\/issues\/12">#12<\/a>/);
  assert.match(html, /<a href="https:\/\/github\.com\/a\/b\/pull\/13" rel="nofollow ugc">#13<\/a>, not a#14 or <code>#15<\/code>/);
  assert.match(html, /Thanks a contributor, at <code>@event<\/code>, me@example\.org/);
});

test("checklists have boxes, and headings go below the page's own", () => {
  const html = toHtml("# Done when\n\n- [x] One\n- [ ] `Two`\n- Three");
  assert.match(html, /<h4>Done when<\/h4>/);
  assert.match(html, /<li class="box checked">One<\/li>\n<li class="box"><code>Two<\/code><\/li>\n<li>Three<\/li>/);
});
