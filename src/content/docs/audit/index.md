---
title: Audit
description: A read-only audit of TALIA against nine lenses, with every finding and its status.
sidebar:
  label: Overview
  order: 1
---

On 2026-12-25 the whole app was audited read-only: every source folder was read against nine lenses, and each finding was then re-checked by a second reviewer who saw only the claim and its location. The audit changed nothing in the app. Fixes come later, in waves, and each wave is logged on the [Changes](/talia/changes/) page.

This site lists 489 findings, 64 of them added during the fix session. 437 are **fixed**, 12 are **closed** by a decision, because a second read refuted them or because the copies differ on purpose, and 40 are **open**. A finding marked **not proven** fits the code, but proving it needs a measurement nobody has taken yet.

## Findings by lens and severity

| Lens | High | Medium | Low | Total |
|---|---|---|---|---|
| [1. Build and release pipeline](/talia/audit/build-and-release-pipeline/) | 4 | 15 | 12 | 31 |
| [2. Data pipelines](/talia/audit/data-pipelines/) | 7 | 17 | 17 | 41 |
| [3. Repeated code](/talia/audit/repeated-code/) | 0 | 17 | 70 | 87 |
| [4. Lower-spec performance](/talia/audit/lower-spec-performance/) | 3 | 38 | 33 | 74 |
| [5. Hot paths](/talia/audit/hot-paths/) | 0 | 5 | 11 | 16 |
| [6. Unused code](/talia/audit/unused-code/) | 1 | 1 | 39 | 41 |
| [7. Uniformity across modules](/talia/audit/uniformity/) | 2 | 15 | 26 | 43 |
| [8. Questionable and unused features](/talia/audit/features/) | 0 | 7 | 17 | 24 |
| [9. Standards](/talia/audit/standards/) | 14 | 52 | 66 | 132 |
| **All** | 31 | 167 | 291 | 489 |

## Findings by lens and check

| Lens | Confirmed | Not proven | Added 2026-12-28, not re-checked | Total |
|---|---|---|---|---|
| 1. Build and release pipeline | 26 | 0 | 5 | 31 |
| 2. Data pipelines | 13 | 0 | 28 | 41 |
| 3. Repeated code | 85 | 0 | 2 | 87 |
| 4. Lower-spec performance | 69 | 1 | 4 | 74 |
| 5. Hot paths | 10 | 4 | 2 | 16 |
| 6. Unused code | 41 | 0 | 0 | 41 |
| 7. Uniformity across modules | 39 | 0 | 4 | 43 |
| 8. Questionable and unused features | 8 | 0 | 16 | 24 |
| 9. Standards | 131 | 0 | 1 | 132 |
| **All** | 422 | 5 | 62 | 489 |

## The lenses

1. [Build and release pipeline](/talia/audit/build-and-release-pipeline/): build and release pipeline.
2. [Data pipelines](/talia/audit/data-pipelines/): data pipelines: jar scan, index, tag and recipe resolution, icon render, worker jobs.
3. [Repeated code](/talia/audit/repeated-code/): repeated code and features that belong in one shared core package.
4. [Lower-spec performance](/talia/audit/lower-spec-performance/): performance pitfalls on a lower-spec machine (4-core CPU, 8 GB of RAM, integrated graphics, hard disk).
5. [Hot paths](/talia/audit/hot-paths/): hot paths that could run 10x faster.
6. [Unused code](/talia/audit/unused-code/): unused code.
7. [Uniformity across modules](/talia/audit/uniformity/): design choices that are not uniform across modules.
8. [Questionable and unused features](/talia/audit/features/): questionable and unused features.
9. [Standards](/talia/audit/standards/): anything else against the yardstick.

## What the fields mean

- **Id**: `A<lens>-<number>`. A finding that fits two lenses is filed under the lower number and names the other.
- **Severity**: high is data loss, wrong output, a blocked release or a stall the user sees. Medium is wasted time or resources, or a trap for the next change. Low is tidiness.
- **Effort**: small stays inside one module and under a day. Medium crosses modules. Large changes an interface other modules use.
- **Risk**: how much working behaviour the proposed change could break.
- **Status**: open until a fix lands. "Not proven" marks a finding that fits the code but has not been measured.
- A "10x faster" claim without a measurement is listed as a possible speed-up, not a measured one. The audit did not run the app or the performance harness.

## Known before the audit

These were already on record and are not listed again as findings:

**The performance pass of 2026-10-09**, measured on the built app against a 533-mod test pack with 48,350 items. Since that pass, items 3 and 7 and the line-blame error have been fixed, item 2's lookup per key has become one pass, and the icons table of item 1 no longer holds the images. The timings below are the 2026-10-09 ones and were not taken again.

1. Opening a pack whose index is current scans the whole icons table on the main thread: 0.1 to 0.3 s warm, 2.6 s cold, on every pack open.
2. Lang lookups by key scan the whole lang table, which has no index on the key: 2 to 3 s for each open of the Keybinds view.
3. Every log record opens, appends to and closes the log file synchronously on the main thread: freezes of up to 0.6 s.
4. The audits that run after indexing build the recipe context in one main-thread pass: 0.8 to 1.0 s frozen per pack open.
5. The reward-table preview runs at every pack open and every quest check, even when no reward-table view is shown: 1 to 3 s of main-thread work per open.
6. Icon rendering splits its work into 4 shares on an 8-worker pool, so half the workers idle during the icon stage.
7. Tag-layer collection reads each jar entry with two small async reads: seconds per analysis build.
8. The item rows are rebuilt on the main thread when the index is ready: about 0.2 s.
9. The index database is opened and migrated on the main thread: about 0.2 s per pack open.
10. The first open of the Structures view stalls the window for about 2.5 s.
11. The Commands and Trading views are slow on a warm switch: 0.1 to 0.4 s.
12. The renderer's entry chunk holds the code editor, the 3D library and the terminal in one 12.7 MB file.

Also seen in that pass: the line-blame fetch threw an unhandled rejection when a file is closed before its blame arrives.

**The pre-release review of 2026-12-22**: profile the main process, which held 688 MB of memory in one reading, find what fills it and which jobs are slowest.

**The MCP backlog**, twelve open gaps in the tool set: reading nested jars of a jar named by path in `jars_class`; a quest diff tool; team progress in `live_quests`; JSON text lines in `quests_set` descriptions; a contact sheet of a mod's textures; a diff of two versions of a jar; authors and links in `index_mods`; writing NBT in a world outside the open pack and leaving a backup beside the file in `nbt_write`; widget labels of one library mod's screens in `live_click_widget`; paging a large answer in `recipes_lookup`; and structured refusals in `live_mi_multiblock`.

## Rules for the fixes

- Fixes land in waves, and each wave is checked before the next starts.
- No feature is removed until the project owner approves it by name, and the feature spec is changed first.
