import { existsSync } from "node:fs";
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import { copyEditor } from "./scripts/copy-editor/server.mjs";
import { previewTags } from "./src/lib/site.ts";

const site = "https://lyracoreproject.github.io";

// scripts/pull-docs.mjs leaves this page out when the docs it pulled do not have it.
const hasCommands = existsSync(new URL("./src/content/docs/docs/commands.md", import.meta.url));

export default defineConfig({
  site,
  redirects: { "/docs": "/docs/quickstart/" },
  integrations: [
    copyEditor(),
    starlight({
      title: "LyraCore",
      favicon: "/favicon.svg",
      // Starlight adds its own twitter:card.
      head: [
        { tag: "link", attrs: { rel: "icon", href: "/favicon.ico", sizes: "32x32" } },
        { tag: "link", attrs: { rel: "apple-touch-icon", href: "/apple-touch-icon.png" } },
        { tag: "link", attrs: { rel: "alternate", type: "application/rss+xml", title: "LyraCore blog", href: "/blog/rss.xml" } },
        ...previewTags(site).map((attrs) => ({ tag: "meta", attrs })),
      ],
      customCss: ["./src/styles/docs.css"],
      // Code blocks keep the landing page's dark terminal in both themes.
      expressiveCode: {
        themes: ["night-owl"],
        useStarlightUiThemeColors: false,
        styleOverrides: {
          codeBackground: "#1c1440",
          borderColor: "#382c6e",
          frames: {
            terminalBackground: "#1c1440",
            terminalTitlebarBackground: "#1c1440",
            terminalTitlebarBorderBottomColor: "#382c6e",
            editorBackground: "#1c1440",
            editorTabBarBackground: "#1c1440",
            editorActiveTabBackground: "#1c1440",
            frameBoxShadowCssValue: "none",
          },
        },
      },
      components: {
        Header: "./src/components/DocsHeader.astro",
        Footer: "./src/components/DocsFooter.astro",
        // Starlight shows these in the phone menu.
        SocialIcons: "./src/components/IconLinks.astro",
      },
      sidebar: [
        {
          label: "Start",
          items: [
            { label: "Quickstart", slug: "docs/quickstart" },
            { label: "Run the Official Release", slug: "docs/quickstart-release" },
            { label: "Build from source", slug: "docs/quickstart-source" },
            { label: "Requirements", slug: "docs/requirements" },
            { label: "Windows", slug: "docs/windows" },
            { label: "Troubleshooting", slug: "docs/troubleshooting" },
          ],
        },
        {
          label: "Build",
          items: [
            { label: "Live reload", slug: "docs/live-reload" },
            { label: "Packages", slug: "docs/packages" },
            { label: "Package API", slug: "docs/package-api" },
            { label: "World Editor", slug: "docs/world-editor" },
          ],
        },
        {
          label: "Run",
          items: [
            { label: "Importing the world", slug: "docs/importing-the-world" },
            { label: "Playing from another machine", slug: "docs/lan-play" },
            { label: "Running a local Realm", slug: "docs/local-realm" },
            { label: "Updating a Realm", slug: "docs/updating" },
            ...(hasCommands ? [{ label: "Chat commands", slug: "docs/commands" }] : []),
          ],
        },
      ],
    }),
  ],
});
