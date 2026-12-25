// Pulls LyraCore's GitHub milestones and their issues into src/content/milestones.json, which the
// Roadmap pages are built from. It never fails the build. When GitHub's API does not answer, it takes
// what the live site published with its last build, at /roadmap/data.json. When that is missing too,
// it writes no list and the page links to GitHub instead of claiming that nothing is planned.
// Comments and people's names are not kept.
//
//   GITHUB_TOKEN              raises GitHub's rate limit; the deploy workflow passes its own
//   LYRACORE_MILESTONES_FILE  a local file in the same format, for previewing the page

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getAll, getJson, REPO } from "./github.mjs";

const LIVE_COPY = "https://lyracoreproject.github.io/roadmap/data.json";
const outFile = path.resolve("src/content/milestones.json");

const text = (value) => (value ?? "").replaceAll("\r\n", "\n").trim();

function slimIssue(issue) {
  const dropped = ["not_planned", "duplicate"].includes(issue.state_reason);
  return {
    number: issue.number,
    title: text(issue.title) || `#${issue.number}`,
    body: text(issue.body),
    state: issue.state !== "closed" ? "open" : dropped ? "dropped" : "done",
    labels: (issue.labels ?? []).map((label) => label?.name ?? label).filter((name) => typeof name === "string"),
    url: issue.html_url,
  };
}

function slimMilestone(milestone, issues) {
  return {
    number: milestone.number,
    title: text(milestone.title) || `Milestone ${milestone.number}`,
    description: text(milestone.description),
    open: milestone.state !== "closed",
    url: milestone.html_url,
    issues: issues.filter((issue) => issue.milestone?.number === milestone.number).map(slimIssue),
  };
}

async function fromGitHub(env, fetch) {
  const milestones = await getAll("milestones?state=all", env, fetch);
  // GitHub lists pull requests as issues too.
  const issues = (await getAll("issues?milestone=*&state=all&sort=created&direction=asc", env, fetch))
    .filter((issue) => !issue.pull_request);
  return milestones.map((milestone) => slimMilestone(milestone, issues));
}

function readCopy(copy, from) {
  if (!Array.isArray(copy.milestones)) throw new Error(`${from} holds no list`);
  return { at: copy.at, milestones: copy.milestones };
}

/**
 * `at` is when GitHub gave the list. `milestones` is null when no source had one, which is not the
 * same as an empty list.
 */
export async function loadMilestones({ env = process.env, fetch = globalThis.fetch, warn = console.warn, now = new Date() } = {}) {
  const file = env.LYRACORE_MILESTONES_FILE;
  if (file) return { source: file, ...readCopy(JSON.parse(await readFile(file, "utf8")), file) };
  try {
    return { source: `${REPO} on GitHub`, at: now.toISOString(), milestones: await fromGitHub(env, fetch) };
  } catch (error) {
    warn(`GitHub gave no milestones (${error.message}). Using the live site's list.`);
  }
  try {
    return { source: LIVE_COPY, ...readCopy(await getJson(LIVE_COPY, {}, fetch), LIVE_COPY) };
  } catch (error) {
    warn(`The live site has no list either (${error.message}). The page will link to GitHub.`);
    return { source: "no source", at: null, milestones: null };
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const prefix = process.env.GITHUB_ACTIONS ? "::warning title=Milestones::" : "milestones: ";
  const { source, at, milestones } = await loadMilestones({ warn: (message) => console.warn(prefix + message) });
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, JSON.stringify({ at, milestones }, null, 2));
  console.log(`milestones: ${milestones?.length ?? "none"} from ${source}`);
}
