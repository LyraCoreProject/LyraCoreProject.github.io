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

/** The picture beside a link to the site. scripts/preview-image.html draws it. */
export const previewTags = (site: string | URL) => {
  const image = new URL("/preview.png", site).href;
  return [
    { property: "og:image", content: image },
    { property: "og:image:type", content: "image/png" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "LyraCore: a vanilla server built for change" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: image },
  ];
};
