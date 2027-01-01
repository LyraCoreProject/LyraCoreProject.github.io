// LyraCore 0.2, "Transfusion": where its page is, and whether it is out.
import { getPosts, getReleases } from "./content";
import { releasesOf } from "./release-notes";

/** To move the page, change this and the place of src/pages/releases/0.2.astro. A release's own page is
 *  named after its tag, /releases/v0.2.0/, so the two addresses are never the same. */
export const transfusionHref = "/releases/0.2/";

/**
 * The one condition between "Coming soon" and the page with the install commands. It is a fact from GitHub: 0.2
 * is out when a full release v0.2.x has the archive that the install commands download. Until then this is
 * `undefined`. `npm run dev` has a switch to see the site after the Release: see `afterRelease` in content.ts.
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

/** For the editor of the local server, which offers its switch until 0.2 is really out. */
export const stateOf = (release?: Transfusion) => (!release ? "soon" : release.newest.data.sample ? "sample" : "out");
