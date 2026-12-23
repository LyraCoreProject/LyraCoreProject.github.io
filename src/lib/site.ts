export const repo = "https://github.com/LyraCoreProject/LyraCore";
export const discord = "https://discord.gg/Gakp3XF3D4";
export const quickstart = "/docs/quickstart/";

/** The top bar and the footer, in order. The documentation opens on its quickstart. */
export const sections = [
  { label: "Docs", href: quickstart, under: "/docs/" },
  { label: "Blog", href: "/blog/", under: "/blog/" },
  { label: "Releases", href: "/releases/", under: "/releases/" },
];

export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(date);
