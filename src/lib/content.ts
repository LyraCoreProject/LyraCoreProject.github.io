import { existsSync } from "node:fs";
import { getCollection, type CollectionEntry } from "astro:content";
import source from "../content/milestones.json";
import { order } from "./release-notes";
import { readMilestones, type Milestone, type MilestoneData } from "./roadmap";

export type Post = CollectionEntry<"blog">;
export type Release = CollectionEntry<"releases">;

/** Newest first. Drafts are only in `npm run dev`. */
export async function getPosts() {
  const posts = await getCollection("blog", ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** For `npm run dev` only: with the switch beside the Edit button, the site is as it will be once 0.2 is out. */
const afterRelease = () => import.meta.env.DEV && existsSync(".copy-history/after-release");

export async function getReleases() {
  const releases = await getCollection("releases", ({ data }) => !data.sample || afterRelease());
  const byDate = releases.map((entry) => ({ entry, date: entry.data.date, prerelease: entry.data.prerelease }));
  const { lead, others } = order(byDate);
  return { lead: lead?.entry, others: others.map(({ entry }) => entry) };
}

/** How long a post takes to read, at 220 words a minute. */
export const minutes = (post: Post) => Math.max(1, Math.round((post.body ?? "").split(/\s+/).length / 220));

export const postHref = (post: Post) => `/blog/${post.id}/`;
export const releaseHref = (release: Release) => `/releases/${release.id}/`;
export const milestoneHref = (milestone: Milestone) => `/roadmap/${milestone.id}/`;

export const milestones = readMilestones((source.milestones ?? []) as MilestoneData[]);
