// The words of the 0.2 release page. They are read from the file at every render, so a change shows
// on the next load and does not reload a page that somebody is writing in.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export interface Copy {
  text: Record<string, string>;
  lists: Record<string, string[]>;
  hidden: string[];
  notes: Record<string, string>;
}

export const readCopy = (): Copy => JSON.parse(readFileSync(resolve("src/copy/transfusion.json"), "utf8"));

/** Attributes that only the editor of the local server needs. */
export const editable = (attributes: Record<string, unknown>) => (import.meta.env.DEV ? attributes : {});
