import { readFile } from "node:fs/promises";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob, type Loader } from "astro/loaders";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { opening, pageNotes, releasesOf, slugOf, type ReleaseData } from "./lib/release-notes";

/**
 * For `npm run dev` only: until GitHub has a 0.2, a made-up v0.2.0 joins the list, marked as a sample. The
 * pages show it only with the switch beside the Edit button. It goes into no file, and a build never reads it.
 */
async function withSample(releases: ReleaseData[]) {
  if (!import.meta.env.DEV || releasesOf("0.2", releases.map((release) => ({ ...release, date: new Date(release.date) }))).length) return releases;
  const sample = JSON.parse(await readFile("test/fixtures/releases-after-0.2.json", "utf8")).releases as ReleaseData[];
  return [...sample.filter(({ tag }) => tag === "v0.2.0").map((release) => ({ ...release, sample: true })), ...releases];
}

/** Reads the list that scripts/pull-releases.mjs wrote and renders each release's notes. */
const releasesLoader: Loader = {
  name: "releases",
  load: async ({ store, parseData, renderMarkdown }) => {
    const { releases } = JSON.parse(await readFile("src/content/releases.json", "utf8"));
    store.clear();
    for (const release of await withSample(releases ?? [])) {
      const id = slugOf(release.tag);
      const start = opening(release.notes);
      const data = await parseData({
        id,
        data: { ...release, opening: (await renderMarkdown(start.text)).html, whole: start.whole },
      });
      store.set({ id, data, rendered: await renderMarkdown(pageNotes(release.notes)) });
    }
  },
};

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  blog: defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
    schema: ({ image }) => z.object({
      title: z.string(),
      date: z.coerce.date(),
      author: z.string(),
      summary: z.string(),
      /** The post's tile: up to four characters from what it is about, such as "0.1" or "11s". */
      mark: z.string().min(1).max(4),
      color: z.enum(["violet", "mint", "lilac", "paper", "night"]).default("violet"),
      /** Shown beside the list in place of the mark: a real capture, a few lines of code, or both. */
      picture: image().optional(),
      code: z.string().optional(),
      /** The tag of the release this post accompanies, such as v0.1.0. */
      release: z.string().optional(),
      /** A draft is shown by `npm run dev` and left out of the built site. */
      draft: z.boolean().default(false),
    }),
  }),
  releases: defineCollection({
    loader: releasesLoader,
    schema: z.object({
      tag: z.string(),
      name: z.string(),
      date: z.coerce.date(),
      prerelease: z.boolean(),
      url: z.string(),
      notes: z.string(),
      assets: z.array(z.object({ name: z.string(), size: z.number(), url: z.string() })),
      /** Rendered: what the list shows of the notes, and whether that is all of them. */
      opening: z.string(),
      whole: z.boolean(),
      /** Made up, for `npm run dev`. */
      sample: z.boolean().default(false),
    }),
  }),
};
