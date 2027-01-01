// Pulls the published docs pages from the LyraCore repository into src/content/docs/docs/.
// The pages are written in LyraCore; this site holds no copy of them.
//
// They come from the tag of the release that leads the Releases page, so they describe what a
// reader can install. Until there is a release they come from main. Run pull-releases.mjs first.
//
//   LYRACORE_DOCS_DIR  a local LyraCore checkout to read from, for previewing unmerged docs
//   LYRACORE_DOCS_REF  the branch, tag or commit to fetch from GitHub instead of the release's tag

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { order } from "../src/lib/release-notes.ts";

const REPO = "LyraCoreProject/LyraCore";
const outDir = path.resolve("src/content/docs/docs");

// Source path in LyraCore, the page's address under /docs/, and a title when the page's own
// heading is not the word a reader looks for. An `optional` page may be missing at a ref: the site then
// goes without it. Any other missing page fails the build.
export const pages = [
  { src: "docs/quickstart.md", slug: "quickstart" },
  { src: "docs/quickstart-release.md", slug: "quickstart-release" },
  { src: "docs/quickstart-source.md", slug: "quickstart-source" },
  { src: "docs/requirements.md", slug: "requirements" },
  { src: "docs/windows.md", slug: "windows", title: "Windows" },
  { src: "docs/troubleshooting.md", slug: "troubleshooting" },
  { src: "docs/development-reload.md", slug: "live-reload", title: "Live reload" },
  { src: "packages/README.md", slug: "packages" },
  { src: "docs/package-api.md", slug: "package-api" },
  { src: "docs/world-editor.md", slug: "world-editor" },
  { src: "docs/importing-the-world.md", slug: "importing-the-world" },
  { src: "docs/lan-play.md", slug: "lan-play" },
  { src: "docs/local-realm.md", slug: "local-realm" },
  { src: "docs/updating.md", slug: "updating" },
  // On release/0.1 and not yet on main. Once it is on main too, `optional` can go.
  { src: "docs/commands.md", slug: "commands", title: "Chat commands", optional: true },
];

/** `releases` is the list pull-releases.mjs wrote: null when no source had one. */
export function docsRef(releases, env = process.env) {
  if (env.LYRACORE_DOCS_REF) return env.LYRACORE_DOCS_REF;
  const { lead } = order((releases ?? []).map(({ tag, date, prerelease }) => ({ tag, date: new Date(date), prerelease })));
  return lead?.tag ?? "main";
}

async function fromGitHub(ref, fetch) {
  return Promise.all(pages.map(async ({ src, optional }) => {
    const response = await fetch(`https://raw.githubusercontent.com/${REPO}/${ref}/${src}`);
    if (optional && response.status === 404) return null;
    if (!response.ok) throw new Error(`${src} at ${ref}: HTTP ${response.status}`);
    return response.text();
  }));
}

async function fromDisk(dir) {
  return Promise.all(pages.map(({ src, optional }) =>
    readFile(path.join(dir, src), "utf8").catch((error) => {
      if (optional && error.code === "ENOENT") return null;
      throw error;
    })));
}

/** Every page from one ref, with null for an optional page that it lacks. A release's tag that lacks a page gives way to main for all of them. */
export async function loadPages(ref, { fallback = false, fetch = globalThis.fetch, warn = console.warn } = {}) {
  try {
    return { ref, texts: await fromGitHub(ref, fetch) };
  } catch (error) {
    if (!fallback || ref === "main") throw error;
    warn(`The docs at ${ref} could not be read (${error.message}). Using main.`);
    return { ref: "main", texts: await fromGitHub("main", fetch) };
  }
}

// A link to another page of this build stays on the site. Any other relative link goes to GitHub, at the
// ref the page came from, so that both describe the same version.
function rewriteLink(target, src, ref, published) {
  if (/^([a-z]+:|#|\/)/i.test(target)) return target;
  const [file, fragment] = target.split("#");
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(src), file));
  const hash = fragment ? `#${fragment}` : "";
  const page = published.find((page) => page.src === resolved);
  if (page) return `/docs/${page.slug}/${hash}`;
  const kind = /\.[a-z0-9]+$/i.test(resolved) ? "blob" : "tree";
  return `https://github.com/${REPO}/${kind}/${ref}/${resolved}${hash}`;
}

// A page's description, for search results and link previews, is its own first sentence. A page
// that opens with anything but a paragraph gets none.
function describe(lines) {
  const start = lines.findIndex((line) => line.trim());
  if (start === -1 || /^\s*([#>|<\-*]|```|~~~|\d+\.)/.test(lines[start])) return "";
  const end = lines.findIndex((line, at) => at > start && !line.trim());
  const paragraph = lines
    .slice(start, end === -1 ? undefined : end)
    .join(" ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "");
  return paragraph.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? "";
}

export function convert(markdown, page, ref, published = pages) {
  const lines = markdown.split("\n");
  const headingAt = lines.findIndex((line) => line.startsWith("# "));
  if (headingAt === -1) throw new Error(`${page.src} has no top-level heading`);
  const title = page.title ?? lines[headingAt].slice(2).replaceAll("`", "").trim();
  lines.splice(0, headingAt + 1);

  let fenced = false;
  const body = lines.map((line) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) return line;
    return line.replace(/\]\(([^)\s]+)\)/g, (_, target) => `](${rewriteLink(target, page.src, ref, published)})`);
  });

  const description = describe(lines);
  const frontmatter = [
    "---",
    `title: ${JSON.stringify(title)}`,
    ...(description ? [`description: ${JSON.stringify(description)}`] : []),
    // A tag cannot be edited, so an edit always starts from main.
    `editUrl: https://github.com/${REPO}/edit/main/${page.src}`,
    "---",
  ];
  return [...frontmatter, ...body].join("\n").replace(/\n{3,}/g, "\n\n");
}

async function releaseList() {
  try {
    return JSON.parse(await readFile("src/content/releases.json", "utf8")).releases;
  } catch {
    return null;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const prefix = process.env.GITHUB_ACTIONS ? "::warning title=Docs::" : "docs: ";
  const localDir = process.env.LYRACORE_DOCS_DIR;
  const wanted = docsRef(localDir ? null : await releaseList());
  const { ref, texts } = localDir
    ? { ref: wanted, texts: await fromDisk(localDir) }
    : await loadPages(wanted, { fallback: !process.env.LYRACORE_DOCS_REF, warn: (message) => console.warn(prefix + message) });
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const published = pages.filter((_, at) => texts[at] !== null);
  await Promise.all(pages.map((page, at) =>
    texts[at] !== null && writeFile(path.join(outDir, `${page.slug}.md`), convert(texts[at], page, ref, published))));
  console.log(`docs: ${published.length} pages from ${localDir ?? `${REPO}@${ref}`}`);
}
