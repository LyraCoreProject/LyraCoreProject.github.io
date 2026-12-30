# LyraCoreProject.github.io

The public site for [LyraCore](https://github.com/LyraCoreProject/LyraCore), served at
<https://lyracoreproject.github.io>: a landing page for people choosing a server to build their own
project on, the documentation, a blog, the list of releases and the roadmap.

[DESIGN-BRIEF.md](DESIGN-BRIEF.md) holds the decisions behind the page. Read it before changing
what the page says or how it looks.

```bash
npm install
npm run dev      # local preview with reload
npm run build    # static files in dist/
npm test         # the release and milestone data, the docs source and their fallbacks
```

[Deploy](.github/workflows/deploy.yml) runs on pushes to `main`, on manual dispatch and daily
at 04:17 UTC to pick up docs and releases. Set the repository's Pages source to GitHub Actions.

## Documentation

The pages under `/docs/` are written in LyraCore. `scripts/pull-docs.mjs` copies them at build time,
from the tag of the newest full release, or of the newest pre-release until there is a full one.
Before the first release, and when no list of releases can be read, they come from `main`.
If any page at the selected tag is unavailable, the build retries the entire set from `main`.
An explicit `LYRACORE_DOCS_REF` disables that fallback.
[ADR 0004](docs/adr/0004-docs-follow-the-release.md) says why. To see the pages of a branch:

```bash
LYRACORE_DOCS_REF=release/0.1 npm run dev
```

## Blog

A post is a Markdown file in `src/content/blog/`. The file's name is its address.

```yaml
---
title: LyraCore 0.1
date: 2026-12-23
author: Author name
summary: One sentence, for the list, the feed and link previews.
mark: "0.1"       # its tile in the list: up to four characters from what the post is about
color: violet     # optional: violet, mint, lilac, paper or night
picture: ./a.png  # optional: a real capture, shown beside the list in place of the mark
code: rolled *= 10;   # optional: a few lines of code, shown the same way or above the picture
release: v0.1.0   # optional: the tag of the release this post is about
draft: true       # shown by `npm run dev`, left out of the built site
---
```

Every page has the same link preview picture, `public/preview.png`. `scripts/preview-image.html` draws
it and says how.

A post with `release` and that release's page link to each other. Remove `draft` to publish.

## Releases

`scripts/pull-releases.mjs` reads LyraCore's GitHub Releases at build time. When GitHub does not
answer, the build uses the list the live site published last, at `/releases/data.json`.
[ADR 0003](docs/adr/0003-releases-at-build-time.md) says why. To see the pages with sample releases:

```bash
LYRACORE_RELEASES_FILE=test/fixtures/releases.json npm run dev
```

## Roadmap

Every [milestone in LyraCore](https://github.com/LyraCoreProject/LyraCore/milestones) has a page under
`/roadmap/`, named after its title: the milestone `0.1.1` is at `/roadmap/0.1.1/`. To add one, create
the milestone on GitHub and give it issues. Its page appears with the next build; this repository does
not change. A closed milestone keeps its page, moves to "Finished" and links to its release.

The Roadmap page shows the first paragraph of the description. To give a version a name, put it in bold
on a line of its own above that paragraph.

To group a milestone's issues, put a list like this in its description on GitHub:

```markdown
- Package tools: #1993-#2007
- Running a Realm: #2036-#2039, #2050
```

Issues in no group come last, under "Other issues". Without such a list there is one list of issues.

| On GitHub | On the page |
| --- | --- |
| Closed | Done |
| Closed as not planned, or as a duplicate | Left out, and not counted |
| Label `in progress` | In progress |
| Label `ready-for-agent` or `help wanted`, with nothing open under "Needs first" | Ready to pick up |
| A section `## Needs first` with a list of `#number` | "Blocked by", with links |

`scripts/pull-milestones.mjs` reads the milestones and issues at build time. When GitHub does not
answer, the build uses what the live site published last, at `/roadmap/data.json`.
[ADR 0005](docs/adr/0005-roadmap-from-milestones.md) says why. To see the pages with sample milestones:

```bash
LYRACORE_MILESTONES_FILE=test/fixtures/milestones.json npm run dev
```

## Rules

The commands on the landing page must match the LyraCore README. `src/pages/index.astro` holds two
sets: the README's at the newest release, with that release's tag filled in, and the one on `main`
for as long as there is no release. The Discord invite is in `src/lib/site.ts` and nowhere else. This repo never contains or links game
data; screenshots and recordings of the client are fine, with `footageNotice` from the same file under
them.

## License

The site's code is dual-licensed under [MIT](LICENSE-MIT) or [Apache 2.0](LICENSE-APACHE), at your
option, like LyraCore.
