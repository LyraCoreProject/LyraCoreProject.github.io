// What the scripts that read LyraCore's GitHub data at build time have in common.

export const REPO = "LyraCoreProject/LyraCore";
const PAGE = 100;

export async function getJson(url, headers, fetch) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

/** Every page of one of the repository's lists, such as "releases" or "issues?state=all". */
export async function getAll(list, env, fetch) {
  const url = `${env.GITHUB_API_URL || "https://api.github.com"}/repos/${REPO}/${list}${list.includes("?") ? "&" : "?"}per_page=${PAGE}`;
  const headers = {
    accept: "application/vnd.github+json",
    "user-agent": "lyracore-site",
    ...(env.GITHUB_TOKEN ? { authorization: `Bearer ${env.GITHUB_TOKEN}` } : {}),
  };
  const all = [];
  for (let page = 1; ; page++) {
    const batch = await getJson(`${url}&page=${page}`, headers, fetch);
    if (!Array.isArray(batch)) throw new Error(`${url}: no list`);
    all.push(...batch);
    if (batch.length < PAGE) return all;
  }
}
