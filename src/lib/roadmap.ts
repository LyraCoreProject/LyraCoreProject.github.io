// What the Roadmap pages make of GitHub's milestones: the parts of a version, the state of each issue
// and what it waits for. Everything comes from GitHub, so a new milestone needs no change here.

export interface IssueData {
  number: number;
  title: string;
  body: string;
  /** "dropped" is closed without being done. It is not shown or counted. */
  state: "open" | "done" | "dropped";
  labels: string[];
  url: string;
}

export interface MilestoneData {
  number: number;
  title: string;
  description: string;
  open: boolean;
  url: string;
  issues: IssueData[];
}

export type State = "done" | "progress" | "ready" | "open";

export interface Need { number: number; title?: string; done?: boolean }

export interface Issue extends Omit<IssueData, "state" | "labels"> {
  state: State;
  /** The issues it lists under "Needs first", and how many of those in this milestone are not done. */
  needs: Need[];
  waits: number;
}

export interface Part { name: string; issues: Issue[] }

export interface Milestone {
  /** Its step of the address. */
  id: string;
  title: string;
  open: boolean;
  url: string;
  /** The description without its list of parts. */
  text: string;
  /** Its first paragraph, with the milestone's name when a line such as "**Exodus**" comes before it. */
  summary: string;
  /** Empty when the milestone has no issues; one part without a name when it lists no parts. */
  parts: Part[];
  issues: Issue[];
}

const READY = ["ready-for-agent", "help wanted"];
const REFS = String.raw`#\d+(?:\s*(?:-|–|—|to)\s*#?\d+)?`;
const PART = new RegExp(String.raw`^\s*(?:[-*+]|\d+[.)])\s+(.+?)\s*:\s*(${REFS}(?:\s*,\s*${REFS})*)\s*\.?\s*$`);

/** Takes list items such as "- Package tools: #1993-#2007, #2050" out of a milestone's description. */
export function readParts(description: string) {
  const parts: { name: string; has: (issue: number) => boolean }[] = [];
  const text = description.split("\n").filter((line) => {
    const [, name, refs] = line.match(PART) ?? [];
    if (!refs) return true;
    const ranges = refs.split(",").map((range) => (range.match(/\d+/g) ?? []).map(Number));
    parts.push({ name, has: (issue) => ranges.some(([from, to = from]) => issue >= from && issue <= to) });
    return false;
  }).join("\n").trim();
  return { text, parts };
}

/** Takes the section "Needs first" out of an issue, when it is a plain list of issue numbers. */
export function readNeeds(body: string) {
  const section = body.match(/(?:^|\n)#{1,6} +needs first *(?:\n([\s\S]*?))?(?=\n#{1,6} |$)/i);
  const lines = (section?.[1] ?? "").split("\n").filter((line) => line.trim());
  const numbers = lines.map((line) => Number(line.match(/^\s*[-*+]\s+(?:\[[ x]\]\s+)?#(\d+)\s*$/i)?.[1]));
  if (!section || numbers.some(Number.isNaN)) return { text: body, needs: [] };
  return { text: body.replace(section[0], "").trim(), needs: [...new Set(numbers)] };
}

function readSummary(text: string) {
  const paragraphs = text.split(/\n\s*\n/).filter((block) => !/^\s*(#|[-*+] )/.test(block));
  return paragraphs.slice(0, /^\s*\*\*[^*\n]+\*\*\s*$/.test(paragraphs[0] ?? "") ? 2 : 1).join("\n\n");
}

function readIssues(all: IssueData[]): Issue[] {
  const kept = all.filter(({ state }) => state !== "dropped");
  const byNumber = new Map(kept.map((issue) => [issue.number, issue]));
  return kept.sort((a, b) => a.number - b.number).map(({ labels, state, ...issue }) => {
    const { text, needs: numbers } = readNeeds(issue.body);
    const needs = numbers.map((number) => {
      const other = byNumber.get(number);
      return { number, title: other?.title, done: other && other.state === "done" };
    });
    const waits = needs.filter(({ done }) => done === false).length;
    const has = (...names: string[]) => names.some((name) => labels.includes(name));
    return {
      ...issue,
      body: text,
      needs,
      waits,
      state: state === "done" ? "done" : has("in progress") ? "progress" : has(...READY) && !waits ? "ready" : "open",
    };
  });
}

function intoParts(issues: Issue[], named: ReturnType<typeof readParts>["parts"]): Part[] {
  const left = new Set(issues);
  const parts = named.map(({ name, has }) => {
    const own = [...left].filter(({ number }) => has(number));
    own.forEach((issue) => left.delete(issue));
    return { name, issues: own };
  }).filter((part) => part.issues.length);
  return left.size ? [...parts, { name: parts.length ? "Other issues" : "", issues: [...left] }] : parts;
}

/** Versions in order, so 0.1.1 comes before 0.2 and 0.10 after it. Other titles come after them. */
const { compare } = new Intl.Collator("en", { numeric: true });
const isNamed = ({ title }: Milestone) => Number(!/^LyraCore \d/.test(title));
const byVersion = (a: Milestone, b: Milestone) => isNamed(a) - isNamed(b) || compare(a.title, b.title);

/** Open milestones, the next version first, then the closed ones, the last version first. */
export function readMilestones(all: MilestoneData[]) {
  const taken = new Set(["data.json"]);
  const milestones = [...all].sort((a, b) => a.number - b.number).map(({ number, title, description, open, url, issues }): Milestone => {
    const slug = title.toLowerCase().replace(/[^a-z\d.]+/g, "-").replace(/^[.-]+|[.-]+$/g, "");
    const id = !slug || taken.has(slug) ? `milestone-${number}` : slug;
    taken.add(id);
    const { text, parts } = readParts(description);
    const read = readIssues(issues);
    return {
      id,
      title: /^v?\d/.test(title) ? `LyraCore ${title.replace(/^v/, "")}` : title,
      open,
      url,
      text,
      summary: readSummary(text),
      parts: intoParts(read, parts),
      issues: read,
    };
  }).sort(byVersion);
  return { open: milestones.filter(({ open }) => open), closed: milestones.filter(({ open }) => !open).reverse() };
}

/** A large version such as 0.2, with the patch versions that follow it, such as 0.2.1 and 0.2.x. */
export interface Version {
  title: string;
  /** Missing when GitHub has a milestone only for its patch versions. */
  main?: Milestone;
  patches: Milestone[];
  /** Whether it or one of its patch versions is open. */
  open: boolean;
}

/** Puts each patch version under its large version, from the numbers alone. The first version comes first. */
export function intoVersions(milestones: Milestone[]): Version[] {
  const versions = new Map<string, Version>();
  for (const milestone of [...milestones].sort(byVersion)) {
    const large = milestone.title.match(/^(LyraCore \d+\.\d+)\.[\dx]+$/)?.[1];
    const title = large ?? milestone.title;
    const version = versions.get(title) ?? { title, patches: [], open: false };
    if (large) version.patches.push(milestone);
    else version.main = milestone;
    version.open ||= milestone.open;
    versions.set(title, version);
  }
  return [...versions.values()];
}

/** The name on a line of its own, the paragraph after it, and that paragraph's first sentence. */
export function readWords(summary: string) {
  const [, name = "", text] = summary.match(/^\s*\*\*([^*\n]+)\*\*\s*(?:\n\s*\n|$)([\s\S]*)$/) ?? [, "", summary];
  return { name, text, first: text.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] ?? text };
}

export const count = (issues: Issue[], state: State) => issues.filter((issue) => issue.state === state).length;

/** How far a version is, in a few words. One that has not begun gets only its number of issues. */
export function tally({ issues }: Milestone) {
  const total = issues.length, done = count(issues, "done");
  const all = `${total} ${total === 1 ? "issue" : "issues"}`;
  const begun = done + count(issues, "progress") > 0;
  const text = !total ? "No issues yet" : done === total ? `${all} done` : begun ? `${done} of ${all} done` : all;
  return { text, ready: count(issues, "ready") };
}

/** Whether a release's tag is a milestone's version. "LyraCore 0.2" and "v0.2.0" are the same one. */
export function isVersion(tag: string, title: string) {
  const parts = (version: string) => version.replace(/^(LyraCore |v)/, "").replace(/^(\d+\.\d+)$/, "$1.0");
  return parts(tag) === parts(title);
}
