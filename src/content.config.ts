import { readFile } from "node:fs/promises";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob, type Loader } from "astro/loaders";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { opening, pageNotes, slugOf, type ReleaseData } from "./lib/release-notes";

/** Reads the list that scripts/pull-releases.mjs wrote and renders each release's notes. */
const releasesLoader: Loader = {
  name: "releases",
  load: async ({ store, parseData, renderMarkdown }) => {
    const { releases } = JSON.parse(await readFile("src/content/releases.json", "utf8"));
    store.clear();
    for (const release of (releases ?? []) as ReleaseData[]) {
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
    schema: z.object({
      title: z.string(),
      date: z.coerce.date(),
      author: z.string(),
      summary: z.string(),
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
    }),
  }),
};
