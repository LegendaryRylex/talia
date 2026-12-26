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

Two findings came up while fixing wave 1 and were fixed the same day. Checked by typecheck and the unit tests.

- [A9-158](/talia/audit/standards/): a villager book save is blocked when a trade file it writes to can't be read.
- [A9-159](/talia/audit/standards/): a command drafts, generator drafts or recent commands file that can't be read is moved to a `.bak` name before the next save. Three more stores with the same overwrite got the same fix.

Wave 2, edits dropped on a tab switch. Checked by typecheck and the unit tests. The settings draft and a staged loot edit were also checked in a dev copy of the app.

- One registry of unsaved work now feeds the three prompts: closing a tab, closing or switching the pack, and closing the window.
- [A9-017](/talia/audit/standards/): staged quest, reward table and loot edits clear only when the pack changes, so toggling read-only keeps them. Closing the pack or the window asks first. They are not in the recovery stash yet.
- [A9-015](/talia/audit/standards/): unsaved GuideMe preset edits prompt with Save, Don't save and Cancel.
- [A9-013](/talia/audit/standards/): the settings draft is kept in a store, so it survives a tab switch, and closing the tab asks first.
- [A7-001](/talia/audit/uniformity/): typed issue replies, notes, diagnoses and reports are kept per tab, and a sync updates only the fields nobody typed in. The imagery form keeps its values too.
- [A7-002](/talia/audit/uniformity/): shop and economy settings edits are kept per open tab, with their unsaved mark.

Wave 3, wrong output. Checked by typecheck and the unit tests, not yet in the running app.

- [A2-003](/talia/audit/data-pipelines/): the index applies `replace` and `remove` from tag files in layer order, through the same tag-file reader as the layered resolver. An existing index rebuilds once. A tag file with load conditions is still read as a plain union.
- [A2-004](/talia/audit/data-pipelines/): the condition check takes its ids from the version table, so `neoforge:never` and `neoforge:registered` work on 26.1.2.
- [A9-001](/talia/audit/standards/): the raw material tree merges identical slots before it expands them.
- [A6-003](/talia/audit/unused-code/): the quest text dialect is reset when a pack is opened or closed in the window.
- [A9-014](/talia/audit/standards/): tag member caches in recipe cards clear on a pack switch and on an index rebuild. Captured recipe screens clear on a pack switch.

Release blockers. Checked by typecheck, the unit tests and a run of the release gate. The installer script compiles, but no install or uninstall was run.

- [A9-010](/talia/audit/standards/): Quests, Trading, GuideMe and the other views need only a detected pack again. Content Sync alone stays behind its channel, and a test covers every channel.
- [A1-002](/talia/audit/build-and-release-pipeline/): the installer refuses a data folder that has files in it and is not a TALIA data folder. Uninstall deletes only the folders and files TALIA writes.
- [A1-003](/talia/audit/build-and-release-pipeline/): the hard-coded mod condition became a generic `customConditions` convention entry, so the app names no mod for it.
- [A1-004](/talia/audit/build-and-release-pipeline/), [A1-005](/talia/audit/build-and-release-pipeline/), [A9-018](/talia/audit/standards/): test fixtures use invented pack names and namespaces. The gate reports nothing under `app/test`.

## 2026-12-25

The [audit](/talia/audit/) was read-only and made no changes to the app.
