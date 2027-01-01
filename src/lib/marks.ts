// The three inline marks that the copy may use: **bold**, `code` and [text](address).
const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A number and its unit stay on one line. */
const joinUnits = (text: string) => text.replace(/(\d) (?=(?:ms|s|%)(?![a-z]))/g, "$1\u00a0");

export const toMarkup = (text: string) =>
  joinUnits(escape(text))
    .split(/(`[^`]+`)/)
    .map((part) =>
      /^`[^`]+`$/.test(part)
        ? `<code>${part.slice(1, -1)}</code>`
        : part
            .replace(/\[([^\]]+)\]\(((?:https:\/\/|\/|#)[^\s)]*)\)/g, '<a href="$2">$1</a>')
            .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"),
    )
    .join("");
