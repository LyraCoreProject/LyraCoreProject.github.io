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
npm test         # the release and milestone data, the docs source, their fallbacks and the copy editor
```

A push to `main` deploys through `.github/workflows/deploy.yml`. The repository's Pages source must
be set to GitHub Actions.

## Documentation

The pages under `/docs/` are written in LyraCore. `scripts/pull-docs.mjs` copies them at build time,
from the tag of the newest full release, or of the newest pre-release until there is a full one.
Before the first release, and when no list of releases can be read, they come from `main`.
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

## LyraCore 0.2, "Transfusion"

The band on the front page (`src/components/transfusion/Band.astro`) opens the release's page,
`/releases/0.2/` (`src/pages/releases/0.2.astro`). `src/lib/transfusion.ts` holds the address. The facts
from GitHub stay on the page of the tag, such as `/releases/v0.2.0/`.

Both read their words from `src/copy/transfusion.json`. With `npm run dev` they have an Edit button: change
a text where it stands, hide a section, or leave a note. It saves to that file and keeps the earlier wordings
in `.copy-history/`, which is not in the repository. The built site has no trace of the editor.

Until GitHub has a full release `v0.2.x` with its Linux archive, the page says "Coming soon". Then the install
commands and the notes appear by themselves. `getTransfusion()` in `src/lib/transfusion.ts` is the one condition.
With `npm run dev`, the switch "After release" beside the Edit button shows that version with a made-up release
`v0.2.0`: its number, notes, date and files are not real. A build never has the switch or that release. To build
the site as it is after the Release, for a look only:

```bash
LYRACORE_RELEASES_FILE=test/fixtures/releases-after-0.2.json npm run build
```

With the same Release, the release's page gets the section "watch", and the front page changes in three places:
the diagram under "How it works", one sentence under "Live reload" and the commands under "Packages". The words
are the `watch.`, `how.` and `reload.` texts in the copy file; the commands are in `src/pages/index.astro`.

To make the band a low strip, write `<Band small />` in `src/pages/index.astro`. To end it, remove the band there.

## Roadmap

Every [milestone in LyraCore](https://github.com/LyraCoreProject/LyraCore/milestones) has a page under
`/roadmap/`, named after its title: the milestone `0.1.1` is at `/roadmap/0.1.1/`. To add one, create
the milestone on GitHub and give it issues. Its page appears with the next build; this repository does
not change. A closed milestone keeps its page and links to its release.

The first large version that is open gets the large place on the Roadmap page, with the first paragraph of its
description and the issues in progress. The one after it has a row with the same paragraph, and later ones only
its first sentence. To give a version a name, put it in bold on a line of its own above that paragraph.

A patch version such as `0.2.1` or `0.2.x` is a line under `0.2`, from its number alone. A version moves to
"Finished" when its patch versions are closed too.

To group a milestone's issues, put a list like this in its description on GitHub:

```markdown
- Package tools: #1993-#2007
- Running a Realm: #2036-#2039, #2050
```

A large version can have a poster, shown in the list and on its page. `src/lib/posters.ts` names the public ones.
One that is not public yet goes into `posters/`, which git ignores: `posters/0.5.png`, and in `posters/posters.json`
what it shows, such as `{ "0.5": "…" }`. Only builds on a machine that has the folder show it.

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
