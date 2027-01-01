// The posters of the large versions, for the roadmap. A version without one shows none.
import type { ImageMetadata } from "astro";
import dominion from "../assets/posters/dominion.webp";
import exodus from "../assets/posters/exodus.webp";
import transfusion from "../assets/transfusion/poster.webp";

export interface Poster { image: ImageMetadata; alt: string }

// A poster that is not public yet lies in /posters/, which git ignores: 0.5.png, and in posters.json what it
// shows, as { "0.5": "…" }. The folder may be missing.
const files = import.meta.glob<ImageMetadata>("/posters/*.{png,jpg,webp}", { eager: true, import: "default" });
const texts = Object.values(import.meta.glob<Record<string, string>>("/posters/posters.json", { eager: true, import: "default" }))[0] ?? {};

const posters: Record<string, Poster> = {
  "0.2": { image: transfusion, alt: "Poster for Transfusion, LyraCore 0.2. A figure with purple hair stands beside a worn machine. A glowing red cable runs out of the machine." },
  "0.3": { image: exodus, alt: "Poster for Exodus, LyraCore 0.3. A conductor with purple hair blows a whistle above a steam train that carries monsters through the mountains." },
  "0.4": { image: dominion, alt: "Poster for Dominion, LyraCore 0.4. A figure with purple hair holds a finger to the lips. A city skyline lies beside them like a sound wave." },
};
for (const [path, image] of Object.entries(files)) {
  const version = path.replace(/^.*\/|\.\w+$/g, "");
  posters[version] = { image, alt: texts[version] ?? `Poster for LyraCore ${version}` };
}

/** The poster of a milestone such as "LyraCore 0.2". A patch version such as "LyraCore 0.2.x" has none. */
export const posterOf = (title: string): Poster | undefined => posters[title.replace(/^LyraCore /, "")];
