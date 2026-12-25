# 5. The roadmap is built from GitHub milestones

Date: 2026-12-25

## Status

Accepted

## Context

The site should show what is planned for a version and how far it is. That is already written down in
LyraCore's milestones and issues. A new milestone should get its page without a change to this
repository.

A milestone such as 0.2 has parts, and GitHub has no field for them. Labels would need a new set for
every version. Sub-issues would need a parent issue for every part, which then counts as work itself. A
list in the milestone's description is one edit in one place, and people who read the milestone on
GitHub see it too.

Issues change more often than releases, and anyone can write one.

## Decision

Fetch every milestone and its issues in `scripts/pull-milestones.mjs`, before the
build. When GitHub does not answer, use the live site's copy, as
[ADR 0003](0003-releases-at-build-time.md) does for releases. Each page says when its data was read and links to the milestone and the issues on GitHub.

Read the parts from list items in the milestone's description, such as `- Package tools: #1993-#2007`.
A milestone without them has one list.

Rebuild the site every hour instead of every day. LyraCore does not start a build when an issue
changes.

A reader's browser does not fetch the milestones. That would add two requests and about 110 KB to a
first visit, and GitHub allows 60 requests an hour from one address.

Render the text of issues with markdown-it. Drop raw HTML and pictures, allow only web and mail
addresses in links, and leave out names. Comments, authors and assignees are not fetched into the site.

## Consequences

An issue that someone has just taken can still say "Ready to pick up" until the next build.

An issue added to a milestone shows under "Other issues" until the list in the description names it.

Renaming a milestone changes its page's address.

The site has one more dependency, markdown-it. Astro's own renderer lets HTML through.
