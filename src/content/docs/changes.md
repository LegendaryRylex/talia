---
title: Changes
description: A log of the fixes made for the audit's findings, newest first.
sidebar:
  order: 9
---

Fixes for the [audit](/talia/audit/) findings are logged here, one entry per session, newest first.

## 2026-12-26

Wave 1, data loss on save. Checked by typecheck and the unit tests, not yet in the running app.

- [A9-006](/talia/audit/standards/): text saves go through a temp file and a rename, so a save that fails halfway leaves the old file in place.
- [A9-007](/talia/audit/standards/): a generator save is blocked when the loot modifier list, lang file or job site tag file it merges into can't be read. Only a missing file counts as empty.
- [A9-008](/talia/audit/standards/): a trial spawner drafts file that can't be read is moved to a `.bak` name before the next draft is saved.
- [A9-009](/talia/audit/standards/): worldgen drafts are checked against a schema. A file that can't be read is moved to a `.bak` name, and a file from a newer version is never rewritten.
- [A3-011](/talia/audit/repeated-code/), in part: one shared atomic-write helper now exists and these four fixes use it. The other copies still have to move to it, so the finding stays open.

## 2026-12-25

The [audit](/talia/audit/) was read-only and made no changes to the app.
