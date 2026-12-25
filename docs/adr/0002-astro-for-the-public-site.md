# 2. Astro for the public site

Date: 2026-12-08

## Status

Accepted. Supersedes [1. React and TypeScript for the public site](0001-react-for-the-public-site.md).

## Context

ADR 0001 chose Vite, React and MDX for a landing page and a quickstart guide, with a realm status
widget in mind. The 2026-12-08 design brief changed the scope: one landing page now, no status
widget, and an official documentation section later under the same site and look.

A documentation section needs navigation, search and Markdown pages. In React those are built by
hand.

## Decision

Build the site with Astro. The landing page is one `.astro` file that builds to static HTML and CSS.
Starlight serves the documentation under `/docs`. Its [stylesheet](../../src/styles/docs.css)
matches the colour and type tokens in [site.css](../../src/styles/site.css).

## Consequences

The page uses JavaScript for the copy buttons and demo recordings. Astro
still accepts React components, so the reason ADR 0001 gave for React, the maintainer's daily
familiarity, is kept for any interactive part added later.

GitHub Pages must build from GitHub Actions, not from the branch.
