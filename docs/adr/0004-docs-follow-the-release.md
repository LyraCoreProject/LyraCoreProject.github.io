# 4. The docs follow the newest release

Date: 2026-12-23

## Status

Accepted

## Context

The docs pages were copied from LyraCore's `main` at every build. A reader installs a release, and
`main` can describe commands which that release does not have.

## Decision

Copy the pages from the tag of the release that leads the Releases page: the newest full release, or
the newest pre-release until there is a full one. The landing page's install commands use the same
release.

Before the first release, and when no list of releases can be read, both use `main`. If a page
cannot be read at the tag, every page comes from `main`, so that the set is never mixed.

Links from a page to other files in LyraCore point at the same tag. "Edit page" points at `main`,
because a tag cannot be edited.

## Consequences

A correction to the docs reaches the site with the next release, not with the next build.

"Edit page" can open a version of the page that has already changed.

The landing page's commands are written in this repository with the tag filled in. When LyraCore's
README changes its commands, `src/pages/index.astro` has to change too.
