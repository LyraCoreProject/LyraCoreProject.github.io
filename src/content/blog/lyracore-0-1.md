---
# A starting point for the 0.1 announcement, for the maintainer to rewrite. Every statement here
# comes from docs/release-notes-0.1.md and docs/quickstart-release.md on LyraCore's release/0.1
# branch. Square brackets mark what only the maintainer can say.
#
# Before it goes live: write the bracketed parts, set author and date, check that `release` is the
# tag that was published, and remove `draft: true`.
title: LyraCore 0.1
date: 2026-12-23
author: Author name
summary: The first LyraCore you can run without a compiler or a database of your own.
mark: "0.1"
release: v0.1.0
draft: true
---

[Why LyraCore exists, and what you wanted from a server that you could not get.]

LyraCore 0.1 is one archive with everything a Realm needs. Until now, running LyraCore meant building
it. Install the Release, start a Realm, import the world and log in with an unmodified 1.12.1 client,
build 5875.

[A moment from the alphas: what broke, or the first time it felt like a world.]

## What you can do with it

Change spells and add scripts with [Packages](/docs/packages/), without touching the source. In 0.1 a
Package cannot add or change quests, items or creatures unless it contains Rust, and the Official
Release refuses a Package with Rust code. To use one, or to change core systems,
[build from source](/docs/quickstart-source/).

The [World Editor](/docs/world-editor/) edits spawns, items, creatures and spells on the running Realm.
A new import removes most of those edits.

A script played twelve paths on a full imported world, from the first quests in Northshire to two
bosses in Zul'Gurub. It speaks the client's protocol and checks what the server sends back. It covers
the classes, quests, bosses and objects it visits and no others.

## What it is not yet

0.1 is an alpha for your own machine, or a home network of people you trust. Do not host a public Realm
with it: a modified client can cheat its movement, and one player can slow the Realm for everyone.

Expect missing and wrong behavior. Dungeons and raids are uneven, and some encounters have no gameplay
support yet. An alpha cannot be upgraded, so each new one means a new Realm and a new import.

## Next

[What comes after 0.1, and what you want people to try and report.]

Follow [Run the Official Release](/docs/quickstart-release/), and bring what you find to
Discord, linked at the top of every page.
