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

- **Person.** A builder with a private server project in mind. They either run a MaNGOS-family core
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

1. Get a realm running on my machine. Top task; it owns the first screen and the one action.
2. See how I would build my project on it: Packages, live reload, the World Editor.
3. Find the Discord.

## Content and priority

- **First screen.** Icon and name. Tagline: "A vanilla server built for change". One sentence
  saying what it is. A command card with the install line and `lyracore doctor`, `dev up`,
  `account create admin`, each with a copy button. "Try the alpha" is the card's title, grouped
  with the commands; there is no separate button. A small GitHub link. The card ends with a link
  to the full quickstart. The realmlist step and the requirements were taken out of the card on
  2026-12-09; they live in the quickstart. Success 2 now depends on that link.
- **The proud part.** Live reload. It carries the argument, gets the most room and goes straight
  under the first screen.
- **Below, in order.** Live reload with `lyracore dev watch`. The World Editor, with its recording.
  Packages (`new` / `add` / `apply`, with a row of official Packages). A short "how it works" with
  one diagram. Discord. Importing the real world and the requirements were moved to the docs on
  2026-12-09: neither is a reason to choose LyraCore.
- **Footer.** Credits (vmangos, cmangos, mangoszero, wowdev.wiki) and licence.
- **Cut.** Contributing, "lend your agent", Workshop. Conformance and the Feature Ledger. Links to
  `wire-harness`, `stream-pack` and the CLI repo. Realm status. Player guides. News. Comparison
  with other cores. A warning box.

## What loses

| Collision | Decision |
|---|---|
| Run a realm, build on it, or contribute | Run a realm leads. Contributing is out "for now". |
| Compare with rival cores, or show strengths | Show strengths. No rival is named. |
| "I can build on this easily" or "this runs on SpacetimeDB" | Building wins. SpacetimeDB is "cool for the nerds" and gets a short section lower down. |
| Honest warning box, or a page that does not look like a hassle | No box. The word "alpha" in the action carries the status. |
| One guide or two | One. The site links to `docs/quickstart.md` until the docs section exists. |

## Tone

It shows more than it sells: warmer than a bare list of links, far shorter than a product pitch.

- **Accepted:** the first screen of spacetimedb.com, a headline beside a command card with copy
  buttons. "Arrangement drew me, not the look."
- **Rejected:** spacetimedb.com's look and its ten screens of selling (LyraCore is not a SpacetimeDB
  side project, and not a pitch). sqlite.org's bare list (too cold for a project whose bet is that
  starting feels easy).
- **Voice.** Impersonal. No "we" anywhere on the page.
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

- **Direction picked:** light lavender page with a night sky behind the first screen, drawn like
  the brand art: a ribbon orbit with bodies on it, a few still four-point stars, comets. The Lyra
  constellation was found too large and noisy behind the card (2026-12-10); its size and place are
  being settled. Plain lavender below. Reason: it is LyraCore's own colour world, and the
  sections and future docs stay easy to read.
- **Direction turned down:** the dark indigo page. Reason: every developer tool has it, and it is
  the closest to SpacetimeDB.
- **Colour.** Lavender ground, deep indigo ink, violet and teal lines, all from the icon and the
  art. Violet marks the one action. Teal marks commands. The command card stays dark indigo: it
  reads as a terminal and echoes the Vega disc.
- **Star theme.** The constellation, four-point stars and orbit arcs: Lyra as the "space" in
  SpacetimeDB.
- **Type.** A well-made tool manual: one plain sans, one monospace, no display or fantasy lettering.
  The same type must carry the docs.
- **Pictures.** Real captures only: terminal, World Editor, game client on a LyraCore realm.
- **Movement.** The sky: bodies ride the orbit slowly and a comet falls every few seconds; the
  drift and twinkle were dropped as directionless. It holds still for visitors who ask for reduced
  motion. And two recordings, each playing only while on screen: the reload clip (save a file, the
  game changes) and the World Editor clip (move a spawn, it moves in the game).
- **Glass.** The header, the first card and the diagram boxes are glass. Code, commands and
  recordings always sit on solid dark.
- **Density.** One idea per screen-height, about six short sections.
- **Not to be mistaken for:** a private-server portal with fantasy art, gold lettering, a "Play
  now" button and vote links.

## Success

1. New people in Discord arrive with a realm already running, and their first question is about
   building something, not "how do I install this" or "what is this".
2. A builder who has never seen the project pastes the commands from the first screen and logs in
   with their client without opening another page. Test it by handing one person the link.

## Principles

1. **The page is as short as the CLI is simple.** Rules out feature grids, testimonials and any
   section that does not serve a ranked job. From *People: what they fear* and *Density*.
2. **Every claim sits beside a command or a real capture.** Rules out illustration, stock imagery
   and adjectives standing alone. From *Tone* and *Pictures*.
3. **The builder's project is the subject, not LyraCore's.** Rules out contributor calls, player
   signals and technology as a headline. From *Logline* and *What loses*.
4. **Its own sky, not SpacetimeDB's.** Rules out the dark page, starfields and their green. From
   *Look and feel: direction turned down* and *Tone: rejected*.
5. **Whatever the landing page does, a docs page must be able to do too.** Rules out a look that
   only works for one short page. From *Constraints: fixed*.

## Open

- *Proposed:* the sentence "not yet secure enough for a public realm" stays in the quickstart, at
  the step where someone goes from local to public. Off the landing page as decided.
- *Proposed:* dark mode absent from the landing page and left possible for the docs.
- *Proposed:* the one-sentence description under the tagline.
- The reload section uses a recording made on 2026-12-09: three saves in a sword fight, beside
  the real source line and watch output of that take, at the times they have in the recording.
- The typeface is being chosen with the maintainer. The page is built with Atkinson Hyperlegible
  Next and Mono until then.
- The World Editor recording shows Meld's old "Restart the world server" dialog text and clips the
  editor window. A retake waits on a fix in Meld.
