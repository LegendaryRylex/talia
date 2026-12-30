---
title: Audit
description: A read-only audit of TALIA against nine lenses, with every finding and its status.
sidebar:
  label: Overview
  order: 1
---

On 2026-12-25 the whole app was audited read-only: every source folder was read against nine lenses, and each finding was then re-checked by a second reviewer who saw only the claim and its location. The audit changed nothing in the app. Fixes come later, in waves, and each wave is logged on the [Changes](/talia/changes/) page.

This site lists 496 findings, 71 of them added during the fix session. 478 are **fixed**, 14 are **closed** by a decision, because a second read refuted them or because the copies differ on purpose, and 4 are **open**. A finding marked **not proven** fits the code, but proving it needs a measurement nobody has taken yet.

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

## Pending checks and issues

Noted on 2026-12-30. None of these is a filed finding.

- The real installer and uninstaller were not run for the stray file names in a data folder (A1-042). The matching code was compiled and run on its own; the full run waits for a clean machine.
- `perf/issue-rebase-check.mjs` and `perf/repo-choices-check.mjs` need a GitHub account and were not run.
- `perf/shops-guard-check.mjs`, `perf/boot-shop-prep.mjs`, `perf/boot-ledger-check.mjs` and `perf/f42-check-c2.mjs` use the `Continuum2_DEV` pack, which is outside the two test packs a game is booted on. The first also needs a world shop file that pack no longer has.
- `perf/f42-check.mjs` on the 1.21.1 test pack: Modern Industrialization is no longer in the pack, so F42.14, the closed stage, F42.3, F42.4 and F42.22 could not run. Without those parts 7 checks pass. F42.12 failed, probably because the test hook's Java argument never reached the game; not proven. F42.7 failed with no cause found: the capture showed after 243 ms and the type drawing was never seen first.
- `perf/f42-check26.mjs` on the 26.1.2 test pack: F42.9 failed because a `recipe-layouts` folder was already there. F42.17 fails as the session log already records.
- `perf/f39-check.py`: F39.13 passes or fails with the screen the game starts on, and F39.12 with timing on 26.1.2. F39.17 reports 0 slots over 64 on 1.21.1, where acceptance lists it for 26.1.2 only.
- `perf/guide-addons-check.mjs` and `perf/guide-theme-jar-check.mjs` pass on clean copies of the 1.21.1 test pack only. The pack itself holds a theme copy an older run left behind; removing it waits on Q251.
- The Override in pack tab offers no folder choice for a texture. With the default convention the copy goes to `resourcepacks/overrides` even in a pack with KubeJS. Whether the tab gets a choice is not decided.
- A key typed in the first instant after the palette reopens is added to the previous query (`app/src/renderer/src/shell/Palette.tsx`, lines 33 to 37). Seen only at script speed.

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
