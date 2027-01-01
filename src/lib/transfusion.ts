// LyraCore 0.2, "Transfusion": where its page is, and whether it is out.
import { getPosts, getReleases } from "./content";
import { releasesOf } from "./release-notes";

/** To move the page, change this and the address in src/pages/releases/[version].astro. A release's own page is
 *  named after its tag, /releases/v0.2.0/, so the two addresses are never the same. */
export const transfusionHref = "/releases/0.2/";

/**
 * The one condition for the page and for the band on the front page. It is a fact from GitHub: 0.2 is out when
 * a full release v0.2.x has the archive that the install commands download. Until then this is `undefined`, and
 * the built site has neither. `npm run dev` always has a 0.2: see the sample in src/content.config.ts.
 */
export async function getTransfusion() {
  const { lead, others } = await getReleases();
  const entries = [lead, ...others].filter((entry) => entry !== undefined);
  const out = releasesOf("0.2", entries.map(({ data }) => data)).map(({ tag }) => entries.find(({ data }) => data.tag === tag)!);
  if (!out.length) return undefined;
  const first = out.at(-1)!;
  return {
    /** What the install commands install. */
    newest: out[0],
    /** The release whose notes tell about 0.2. */
    first,
    /** The blog post about it, once it is published. */
    post: (await getPosts()).find(({ data }) => data.release === first.data.tag),
  };
}

export type Transfusion = NonNullable<Awaited<ReturnType<typeof getTransfusion>>>;
