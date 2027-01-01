// What the Releases pages do to a release's own notes before rendering them.

export interface ReleaseData {
  tag: string;
  name: string;
  date: string;
  prerelease: boolean;
  url: string;
  notes: string;
  assets: { name: string; size: number; url: string }[];
}

/** Notes up to this length are shown whole in the list of releases. */
const SHORT = 1200;

/** Calls `change` on every ATX heading outside code blocks. A null result removes the line. */
function mapHeadings(markdown: string, change: (hashes: string, text: string, at: number) => string | null) {
  let fence = "";
  return markdown
    .split("\n")
    .map((line, at) => {
      const mark = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
      if (mark && !fence) fence = mark;
      else if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = "";
      const heading = !fence && !mark && line.match(/^(#{1,6})\s+(.*)$/);
      return heading ? change(heading[1], heading[2], at) : line;
    })
    .filter((line) => line !== null)
    .join("\n");
}

/**
 * The page's own h1 is the release's name, so a first heading that repeats it goes and any other
 * top-level heading becomes an h2.
 */
export function pageNotes(notes: string) {
  const first = notes.split("\n").findIndex((line) => line.trim());
  return mapHeadings(notes, (hashes, text, at) => {
    if (hashes !== "#") return `${hashes} ${text}`;
    return at === first && /release notes|lyracore/i.test(text) ? null : `## ${text}`;
  }).trim();
}

/**
 * What the list shows of a release: short notes whole, long notes up to their first heading. The
 * release's name is an h2 there, so headings go down one level.
 */
export function opening(notes: string) {
  const text = pageNotes(notes);
  if (text.length <= SHORT) {
    return { text: mapHeadings(text, (hashes, title) => `${hashes.slice(0, 5)}# ${title}`), whole: true };
  }
  let end = -1;
  mapHeadings(text, (_, title, at) => {
    if (end === -1) end = at;
    return title;
  });
  return { text: end === -1 ? "" : text.split("\n").slice(0, end).join("\n").trim(), whole: false };
}

/** A tag as one step of an address. */
export const slugOf = (tag: string) => tag.replace(/[^\w.+-]+/g, "-");

/** The newest full release leads. Until there is one, the newest pre-release does. */
export function order<T extends { date: Date; prerelease: boolean }>(releases: T[]) {
  const newestFirst = [...releases].sort((a, b) => b.date.getTime() - a.date.getTime());
  const lead = newestFirst.find((release) => !release.prerelease) ?? newestFirst[0];
  return { lead, others: newestFirst.filter((release) => release !== lead) };
}

/** The archive that install.sh downloads for this tag, when the release has it. */
export function installable({ tag, assets }: Pick<ReleaseData, "tag" | "assets">) {
  const version = tag.match(/^v(\d+\.\d+\.\d+[\w.-]*)$/)?.[1];
  return version && assets.some(({ name }) => name === `lyracore-${version}-linux-x86_64.tar.gz`) ? version : undefined;
}

/** The full releases of one version that can be installed, newest first: 0.2 has v0.2.0, v0.2.1 and so on. */
export const releasesOf = <T extends Pick<ReleaseData, "tag" | "assets" | "prerelease"> & { date: Date }>(version: string, releases: T[]) =>
  releases
    .filter((release) => release.tag.startsWith(`v${version}.`) && !release.prerelease && installable(release))
    .sort((a, b) => b.date.getTime() - a.date.getTime());

export function formatSize(bytes: number) {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} kB`;
  if (bytes < 1_000_000_000) return `${Math.round(bytes / 1_000_000)} MB`;
  return `${(bytes / 1_000_000_000).toFixed(1)} GB`;
}
