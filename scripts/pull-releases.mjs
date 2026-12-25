// Pulls LyraCore's GitHub Releases into src/content/releases.json, which the Releases pages are
// built from. It never fails the build. When GitHub's API does not answer, it takes the list that
// the live site published with its last build, at /releases/data.json. When that is missing too,
// it writes no list and the page links to GitHub instead of claiming that there are no releases.
//
//   GITHUB_TOKEN            raises GitHub's rate limit; the deploy workflow passes its own
//   LYRACORE_RELEASES_FILE  a local file in the same format, for previewing the page

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getAll, getJson, REPO } from "./github.mjs";

const LIVE_COPY = "https://lyracoreproject.github.io/releases/data.json";
const outFile = path.resolve("src/content/releases.json");

function slim(release) {
  return {
    tag: release.tag_name,
    name: release.name?.trim() || release.tag_name,
    date: release.published_at,
    prerelease: release.prerelease,
    url: release.html_url,
    notes: (release.body ?? "").replaceAll("\r\n", "\n"),
    assets: release.assets.map(({ name, size, browser_download_url: url }) => ({ name, size, url })),
  };
}

async function fromGitHub(env, fetch) {
  const releases = await getAll("releases", env, fetch);
  return releases.filter((release) => !release.draft && release.published_at).map(slim);
}

async function fromLiveSite(fetch) {
  const { releases } = await getJson(LIVE_COPY, {}, fetch);
  if (!Array.isArray(releases)) throw new Error(`${LIVE_COPY} holds no list`);
  return releases;
}

/** `releases` is null when no source had a list, which is not the same as an empty list. */
export async function loadReleases({ env = process.env, fetch = globalThis.fetch, warn = console.warn } = {}) {
  if (env.LYRACORE_RELEASES_FILE) {
    const { releases } = JSON.parse(await readFile(env.LYRACORE_RELEASES_FILE, "utf8"));
    return { source: env.LYRACORE_RELEASES_FILE, releases };
  }
  try {
    return { source: `${REPO} on GitHub`, releases: await fromGitHub(env, fetch) };
  } catch (error) {
    warn(`GitHub gave no releases (${error.message}). Using the live site's list.`);
  }
  try {
    return { source: LIVE_COPY, releases: await fromLiveSite(fetch) };
  } catch (error) {
    warn(`The live site has no list either (${error.message}). The page will link to GitHub.`);
    return { source: "no source", releases: null };
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const prefix = process.env.GITHUB_ACTIONS ? "::warning title=Releases::" : "releases: ";
  const { source, releases } = await loadReleases({ warn: (message) => console.warn(prefix + message) });
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, JSON.stringify({ releases }, null, 2));
  console.log(`releases: ${releases?.length ?? "none"} from ${source}`);
}
