// Turns the Markdown of GitHub issues and milestones into HTML. Anyone can write an issue, so raw HTML
// is dropped, links go only to web and mail addresses, and pictures are not loaded.

import MarkdownIt from "markdown-it";
import { repo } from "./site.ts";

const markdown = new MarkdownIt({ linkify: true });
// Only full addresses become links: "install.sh" is a file, not a site.
markdown.linkify.set({ fuzzyLink: false, fuzzyEmail: false });

// The parser has to see HTML to be able to drop it.
markdown.options.html = true;
markdown.renderer.rules.html_block = () => "";
markdown.renderer.rules.html_inline = () => "";
markdown.renderer.rules.image = (tokens, at) => markdown.utils.escapeHtml(tokens[at].content);

const escape = markdown.utils.escapeHtml;

/** An address in an issue is relative to that issue, as on GitHub. */
function safeHref(href: string, base: string) {
  try {
    const url = new URL(href, base);
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

markdown.renderer.rules.link_open = (tokens, at, _options, env) => {
  const href = safeHref(String(tokens[at].attrGet("href") ?? ""), env.base);
  return href ? `<a href="${escape(href)}" rel="nofollow ugc">` : "<a>";
};

/** Plain text: "#12" links to GitHub, and a person's name is left out. */
markdown.renderer.rules.text = (tokens, at) => {
  let inLink = 0;
  for (const { type } of tokens.slice(0, at)) inLink += type === "link_open" ? 1 : type === "link_close" ? -1 : 0;
  const text = escape(tokens[at].content).replace(/(^|[^\w`/.@-])@[a-z\d](?:[a-z\d-]*[a-z\d])?(?![\w/])/gi, "$1a contributor");
  return inLink ? text : text.replace(/(^|[^\w&/#])#(\d{1,9})\b/g, `$1<a href="${repo}/issues/$2">#$2</a>`);
};

/** "- [x] Done" in a list becomes an item with a box. */
markdown.core.ruler.push("checkboxes", ({ tokens }) => {
  tokens.forEach((token, at) => {
    const box = token.type === "inline" && tokens[at - 2]?.type === "list_item_open" && token.content.match(/^\[([ x])\] /i);
    const first = token.children?.[0];
    if (!box || first?.type !== "text") return;
    first.content = first.content.slice(box[0].length);
    tokens[at - 2].attrJoin("class", box[1] === " " ? "box" : "box checked");
  });
});

/** `heading` is the level of every heading in the text, below those of the page around it. */
export function toHtml(text: string, { base = repo, heading = 4 } = {}) {
  const env = { base };
  const tokens = markdown.parse(text, env);
  for (const token of tokens) if (token.type.startsWith("heading_")) token.tag = `h${heading}`;
  return markdown.renderer.render(tokens, markdown.options, env).trim();
}

/** A title is plain text, apart from code between backticks. */
export const titleHtml = (title: string) =>
  title.split(/(`[^`]+`)/).map((part, at) => (at % 2 ? `<code>${escape(part.slice(1, -1))}</code>` : escape(part))).join("");
