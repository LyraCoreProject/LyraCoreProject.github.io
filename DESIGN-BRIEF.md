# Design brief: the LyraCore website

Discovery held on 2026-12-08. It replaces the 2026-08-12 `SPEC.md`. Quoted phrases are the maintainer's own words.

## Logline

For someone building their own vanilla server project: LyraCore goes from one command to a running
realm, takes their content as Packages without core edits, and then gets out of their way.

It refuses to be a place to play, a recruiting page, or a showcase for its own technology.

Tested against three ideas: a live player count in the header (no, it speaks to players), an
animated SpacetimeDB diagram as the top picture (no, technology showcase), a row of official
Packages added with one command (yes, it shows "content without core edits").

## People and moment

- **Person.** A builder with a server project in mind. They either run a MaNGOS-family core
  or AzerothCore today, or they are choosing a first core from a shortlist.
- **Moment before.** Other cores are open in other tabs or in memory.
- **What they know.** Emulators, 1.12, realmlists. Nothing needs explaining.
- **What they ask, in order.** What is it, can I use it for my project, how do I start.
- **The old way.** "You're silently comparing to mangos projects which means recompile I think."
  The cost is recompiling the core for every change. The comparison stays silent: the page names
  no project.
- **What they fear.** Hassle: "if LyraCore looks like a hassle they won't pick it." This is why the
  CLI and simple startup exist.

## Jobs

1. Get a realm running on my machine. Top task; it owns the one action. Since 2027-01-01 it follows
   the headline directly.
2. See how I would build my project on it: Packages, live reload, the World Editor.
3. Find the Discord.

## Content and priority

- **First screen.** Icon and name. Tagline: "A vanilla server built for change". One sentence
  saying what it is. Then the install commands. While a release has a band, the band is above all of this. Until
  2027-01-01 the live reload recording stood here.
- **Right after it.** "Try version 0.1.2", with the number of the newest release: the install line and `lyracore doctor`, `dev up`,
  `account create admin` side by side, each with a copy button, then a link to the full
  quickstart. From the first release on, the commands are the README's for the Official Release at
  that tag, import included, and a second link leads to building from source (decided 2026-12-23). The realmlist step and the requirements live in the quickstart.
- **The proud part.** Live reload. It carries the argument. Its recording was the first picture a visitor sees
  until 2027-01-01; the Transfusion band now has that place.
- **Below, in order.** Live reload: a short text, then its recording at full width, with the source line and the
  watch output beside the game. One line under it says what it shows and links to how it works. The World Editor,
  with its recording.
  Packages (`new` / `add` / `apply`, with a row of official Packages). A short "how it works" with
  one diagram. Discord. Importing the real world and the requirements were moved to the docs on
  2026-12-09: neither is a reason to choose LyraCore.
- **Footer.** Credits (vmangos, cmangos, mangoszero, wowdev.wiki) and licence.
- **Cut.** Contributing, "lend your agent", Workshop. Conformance and the Feature Ledger. Links to
  `wire-harness`, `stream-pack` and the CLI repo. Realm status. Player guides. Comparison with other
  cores. A warning box. News stays off the landing page; since 2026-12-23 it has the Blog and
  Releases sections. One exception since 2027-01-01: the band for LyraCore 0.2, described below.
- **Top bar.** Decided on 2026-12-23: Docs, Blog and Releases as words beside the name, then Discord
  and GitHub as their own marks at the far end. It is the same on every page. The docs add search
  and the theme choice.
- **Blog and Releases.** A release page holds the facts: the notes, the install commands and the
  files. The blog post about it is the personal account, and each links to the other. The newest full
  release leads; a pre-release leads only until there is one.

- **Blog.** Decided on 2026-12-23 from prototypes. The list is for scanning: a tile, a title, the date and
  the reading time, with only the newest post's summary. The page's name stays beside the list, with a
  preview of the post under the pointer. A post has its sections beside it, on a line that fills as
  they are read. The tile's mark comes from the post ("0.1", "11s", "×10"), so there is no
  illustration. Tiles may use all of the icon's colours; elsewhere violet still marks the one action.
  The preview changes at once, without a fade.
  - Turned down: posts as a constellation (too much of one idea), a large cover for every post (loud
    all the way down), a permanent reading pane, a before and after for every post (an essay has
    none), the newest release as a poster (it stays above newer posts), one long feed.
- **Roadmap.** Decided on 2026-12-25. A page for each version, for a builder who wants to know what
  comes next: what the version is about, its issues in groups, and how many are done. Progress is
  counted in issues, never in dates. The bar's line and the marks use violet like the line beside a
  post. The page says which issues are ready to pick up, without asking for contributors. Roadmap is the
  fourth word in the top bar. On a phone the two icons move up beside the name, and the docs' bar leaves
  out its own word.
  - The list was changed on 2027-01-01, from prototypes. The large versions are the story, so the version that
    is being worked on gets the space and its poster, and each other version is a compact row. A patch version
    is a line under the version that it follows. Only the current version has a bar: an empty bar over one or
    two issues says little.
  - Turned down: the same row for every version (a patch looked as important as a large version), one line
    through all versions (the finished ones stay on top and push the current one down), the posters on a
    shelf (one version at a time, and most versions have no poster).

## LyraCore 0.2, "Transfusion"

Decided on 2027-01-01 from prototypes: three release pages and three ways to lead to them from the front page.
The update has its own poster, and the maintainer wanted its page "to tell its own story but feel like it
belongs".

- **Chosen for the release's page:** the site's own page with the poster beside it, like a record sleeve. The
  text stays on lavender, in the site's type.
- **Chosen for the front page:** a dark band over the headline, with the poster's picture and the name in the
  poster's lettering. It is news, so it is temporary: it shrinks or goes when the news is old.
- **One story.** The release's page starts with the same band at the same height. On the click the band stays,
  and its picture becomes the poster. With reduced motion the page changes at once.
- **Turned down.**
  - For the release's page, a dark page with the cable running down it, and a comic with a panel for every
    scene. The maintainer preferred the sleeve. Both also put most of the page outside the site's look.
  - For the front page, a row with a small poster under the headline, and a first screen made of three panels.
    The maintainer preferred the band. The panels also pushed the recording more than 550 px down; the band
    pushes it about 300 px.
  - The trailer. It is used elsewhere.
- **Coming soon.** The page and the band can go live before 0.2 is out. Until GitHub has the release, a plain
  label "Coming soon" stands where the button "Get 0.2" will be, and the last section points to the Discord. The
  label leads nowhere, so it does not look like a button. With the release, the install commands, the notes and
  the button appear by themselves. The front page's install commands stay those of the newest release.
- **Numbers.** Each comparison shows the large multiplier and, smaller, the scene where the gain is less. The
  bars of both have one scale. How it was measured is one click away.

**An exception, for this release only.** The dark band, the illustration and the display lettering break *Look
and feel* (no dark page, real captures only, no display lettering) and principle 2. They are allowed on the band
and on the release's page, and nowhere else. `src/styles/transfusion.css` holds the values that belong only to
them. Another release does not inherit them. Red marks only what 0.2 gains; violet still marks the one action.

## What loses

| Collision | Decision |
|---|---|
| Run a realm, build on it, or contribute | Run a realm leads. Contributing is out "for now". |
| Compare with rival cores, or show strengths | Show strengths. No rival is named. |
| "I can build on this easily" or "this runs on SpacetimeDB" | Building wins. SpacetimeDB is "cool for the nerds" and gets a short section lower down. |
| Honest warning box, or a page that does not look like a hassle | No box. Until 2027-01-01 the words "early release" in the action carried the status. The heading now names the version, and the quickstart and the notes carry it. |
| One guide or two | One. The site links to `docs/quickstart.md` until the docs section exists. |

## Tone

It shows more than it sells: warmer than a bare list of links, far shorter than a product pitch.

- **Accepted:** the first screen of spacetimedb.com, a headline beside a command card with copy
  buttons. "Arrangement drew me, not the look."
- **Rejected:** spacetimedb.com's look and its ten screens of selling (LyraCore is not a SpacetimeDB
  side project, and not a pitch). sqlite.org's bare list (too cold for a project whose bet is that
  starting feels easy).
- **Voice.** Impersonal. No "we" anywhere on the page. A blog post speaks as its author.
- **Voice on the page.** The tagline, then: "A World of Warcraft 1.12.1 server you can change while it
  runs." *(proposed wording)*

## Constraints and materials

**Fixed**
- The site lives in `LyraCoreProject.github.io`, on GitHub Pages, at the default address.
- An official documentation section must be addable later under the same site and the same look.
- No game data hosted or linked. Screenshots of the client are fine.
- Commands on the page match the LyraCore README.
- The mascot does not appear on the site.

**Free**
- Tooling: Astro, with Starlight under `/docs` when the docs come. This replaces the August React
  decision, so ADR 0001 in the site repo needs a successor.
- Wordmark and typeface: none exist.

**Materials**
- Four icon SVGs at the LyraCore repo root (Lyra constellation, Vega as the core).
- Brand art supplied on 2026-12-08: lavender banners with the constellation, four-point stars and
  orbit arcs. Use for colour and motif, without the character.
- The 2026-10-24 reload recording, in `~/lyracore-dev-reload-video-20261024/artifacts/`. Built as
  evidence; too dense to be the page's picture.

## Look and feel

- **Direction picked (2026-12-10):** proof first. A flat lavender page whose first picture was the
  reload recording; since 2027-01-01 the recording is in the section "Live reload". No sky, no glass, no colour washes. Surfaces are flat: a hairline border or a
  solid dark block. Only the header, which floats while the page scrolls, has a shadow.
- **Directions turned down.**
  - The night sky with glass (live until 2026-12-10): a ribbon orbit, stars, comets, a glass
    card and header, colour washes. Reason: the decoration was the part that looked generated,
    and it kept the recording a scroll away.
  - The same layout with the decoration removed. Reason: the first screen still showed no product.
  - The dark indigo page. Reason: every developer tool has it, and it is the closest to
    SpacetimeDB.
- **Colour.** Lavender ground, deep indigo ink, violet and teal lines, all from the icon and the
  art. Violet marks the one action. Teal marks commands. The command card stays dark indigo: it
  reads as a terminal and echoes the Vega disc.
- **Star theme.** The Lyra constellation, small, at the right end of the headline. It is the
  page's one decoration and its one gradient.
- **Type.** A well-made tool manual: one plain sans, one monospace, no display or fantasy lettering.
  The same type must carry the docs.
- **Pictures.** Real captures only: terminal, World Editor, game client on a LyraCore realm.
- **Movement.** Lyra draws itself once on load. Two recordings, each playing only while on screen
  and each with a Pause button: the reload clip (save a file, the game changes) and the World
  Editor clip (move a spawn, it moves in the game). Nothing else moves.
- **Density.** One idea per screen-height, about six short sections.
- **Not to be mistaken for:** a private-server portal with fantasy art, gold lettering, a "Play
  now" button and vote links.

## Success

1. New people in Discord arrive with a realm already running, and their first question is about
   building something, not "how do I install this" or "what is this".
2. A builder who has never seen the project pastes the commands from the page and logs in with
   their client. Since 2027-01-01 the commands follow the headline, and the realmlist step
   is in the quickstart, so this takes one link. Test it by handing one person the
   link.

## Principles

1. **The page is as short as the CLI is simple.** Rules out feature grids, testimonials and any
   section that does not serve a ranked job. From *People: what they fear* and *Density*.
2. **Every claim sits beside a command or a real capture.** Rules out illustration, stock imagery
   and adjectives standing alone. From *Tone* and *Pictures*.
3. **The builder's project is the subject, not LyraCore's.** Rules out contributor calls, player
   signals and technology as a headline. From *Logline* and *What loses*.
4. **Its own look, not SpacetimeDB's.** Rules out the dark page, starfields and their green. From
   *Look and feel: direction turned down* and *Tone: rejected*.
5. **Whatever the landing page does, a docs page must be able to do too.** Rules out a look that
   only works for one short page. From *Constraints: fixed*.

## Open

- *Proposed:* the sentence "not yet secure enough for a public realm" stays in the quickstart, at
  the step where someone goes from local to public. Off the landing page as decided.
- *Proposed:* dark mode absent from the landing page. The docs have it, and the Blog and Releases
  pages follow the reader's choice there.
- *Proposed:* the one-sentence description under the tagline.
- The reload section uses a recording made on 2026-12-09: three saves in a sword fight, beside
  the real source line and watch output of that take, at the times they have in the recording.
- The typeface is being chosen with the maintainer. The page is built with Atkinson Hyperlegible
  Next and Mono until then.
- The World Editor recording shows Meld's old "Restart the world server" dialog text and clips the
  editor window. A retake waits on a fix in Meld.
- **When the band goes away,** the first screen has no picture. *Proposed:* the reload recording then moves up
  again, under the headline.
- **Naming a rival.** This brief says that no rival is named, and the page of 0.2 compares itself with vMaNGOS.
  The maintainer has not decided whether the name stays.
- The address of the 0.2 page, `/releases/0.2/`, is not confirmed.
