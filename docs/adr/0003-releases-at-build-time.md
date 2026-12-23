# 3. Releases are fetched at build time

Date: 2026-12-23

## Status

Accepted

## Context

The Releases pages show LyraCore's GitHub Releases. The list can be fetched when the site builds or
in each reader's browser.

A browser gets 60 requests an hour from GitHub's API, shared by everyone behind the same address. It
would show a loading state, then move the page when the list arrives. Release notes would need a
Markdown renderer on the page, and there would be no page per release to link to or to find in a
search engine. In return the list would never be out of date.

The site already rebuilds daily and when LyraCore starts its Deploy workflow.

## Decision

Fetch the releases in `scripts/pull-releases.mjs` before the build, with the workflow's own token.

Every build publishes the list it used at `/releases/data.json`. When GitHub does not answer, the next
build takes the list from there. When that is missing too, the page says that the releases could not
be loaded and links to GitHub. It never says that there are none.

## Consequences

The pages are static, need no script to be read, and give each release its own address.

A new release appears after a build. LyraCore has to start one when it publishes, or the release
waits for the daily build.

A failed request to GitHub does not fail the build. It leaves a warning on the workflow run.
