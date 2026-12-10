// Pulls the published docs pages from the LyraCore repository into src/content/docs/docs/.
// The pages are written in LyraCore; this site holds no copy of them.
//
//   LYRACORE_DOCS_DIR  a local LyraCore checkout to read from, for previewing unmerged docs
//   LYRACORE_DOCS_REF  the branch, tag or commit to fetch from GitHub (default: main)

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const REPO = "LyraCoreProject/LyraCore";
const ref = process.env.LYRACORE_DOCS_REF || "main";
const localDir = process.env.LYRACORE_DOCS_DIR;
const outDir = path.resolve("src/content/docs/docs");

// Source path in LyraCore, the page's address under /docs/, and a title when the page's own
// heading is not the word a reader looks for.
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
];

const bySource = new Map(pages.map((page) => [page.src, page]));

async function read(src) {
  if (localDir) return readFile(path.join(localDir, src), "utf8");
  const response = await fetch(`https://raw.githubusercontent.com/${REPO}/${ref}/${src}`);
  if (!response.ok) throw new Error(`${src} at ${ref}: HTTP ${response.status}`);
  return response.text();
}

// A link to another published page stays on the site. Any other relative link goes to GitHub.
function rewriteLink(target, src) {
  if (/^([a-z]+:|#|\/)/i.test(target)) return target;
  const [file, fragment] = target.split("#");
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(src), file));
  const hash = fragment ? `#${fragment}` : "";
  const page = bySource.get(resolved);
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

function convert(markdown, page) {
  const lines = markdown.split("\n");
  const headingAt = lines.findIndex((line) => line.startsWith("# "));
  if (headingAt === -1) throw new Error(`${page.src} has no top-level heading`);
  const title = page.title ?? lines[headingAt].slice(2).replaceAll("`", "").trim();
  lines.splice(0, headingAt + 1);

  let fenced = false;
  const body = lines.map((line) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) return line;
    return line.replace(/\]\(([^)\s]+)\)/g, (_, target) => `](${rewriteLink(target, page.src)})`);
  });

  const description = describe(lines);
  const frontmatter = [
    "---",
    `title: ${JSON.stringify(title)}`,
    ...(description ? [`description: ${JSON.stringify(description)}`] : []),
    `editUrl: https://github.com/${REPO}/edit/main/${page.src}`,
    "---",
  ];
  return [...frontmatter, ...body].join("\n").replace(/\n{3,}/g, "\n\n");
}

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });
for (const page of pages) {
  await writeFile(path.join(outDir, `${page.slug}.md`), convert(await read(page.src), page));
}
console.log(`docs: ${pages.length} pages from ${localDir ?? `${REPO}@${ref}`}`);
