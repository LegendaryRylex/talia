---
title: Changes
description: A log of the fixes made for the audit's findings, newest first.
sidebar:
  order: 9
---

Fixes for the [audit](/talia/audit/) findings are logged here, one entry per session, newest first.

## 2026-12-30

- A data folder that holds a `desktop.ini`, a `Thumbs.db` or the proxy script from the app's former name no longer counts as mixed ([A1-042](/talia/audit/build-and-release-pipeline/)). The three names are in the installer's list and the data move's list. A unit test covers the move, and the installer was not built or run.
- The export of the recipe types GuideMe draws was run in a 26.1.2 game ([A3-066](/talia/audit/repeated-code/)). The test pack now has GuideMe, and the check puts in a throwaway guide and removes it, since no mod there ships one. It reports 1 guide and 4 recipe types.
- The Tags sidebar says "Nothing matches." when the filter matches no tag ([A7-044](/talia/audit/uniformity/)). The line was approved from a picture.
- The checks owed on the themed dropdowns ran ([A7-029](/talia/audit/uniformity/)). The light theme passed as it was. A closed dropdown is now 29 px like the inputs beside it, and a long entry stops before the arrow. Three follow-ups are decided and wait for a picture check: an ellipsis with the full entry on hover, buttons at 29 px across the app, and the Issues dropdowns on a row of their own in a narrow sidebar.
- Override in pack no longer refuses a copy of a mod's asset into `kubejs` ([A2-045](/talia/audit/data-pipelines/)). The folder loads above the mods' own resources on both versions, so the copy shows in game. Unit tests cover it; the running app was not checked.
- The three dropdown follow-ups were approved from pictures and are in ([A7-029](/talia/audit/uniformity/)). All 141 dropdowns in 62 files go through one shared part. A chosen entry that does not fit ends in an ellipsis, and hovering it shows the full entry. Buttons are 29 px like inputs. The Issues sidebar dropdowns wrap below the filter box when they do not fit, which includes the default sidebar width. The dropdown check gives 40 passes and the view smoke check 43, with no failures.
- The four things left unchecked that day were checked. The Override in pack check passes with the new `kubejs` assertion (20 passes). The installer's own name matching was compiled alone and run on test folders: the three stray names count as TALIA's, where the file before the change called each one foreign. 45 scripts that drive the built app were run against the new dropdown markup. One real break turned up and is fixed: the first entry of the namespace dropdown in the Items toolbar no longer stayed at the top of the open list ([A7-029](/talia/audit/uniformity/)). Three failures that repeat were compared with a build from before the session and fail there too, so they are older: two sample icons that need a game export, and one script that is out of date. Still not run: the real installer, and the scripts that boot a game.
- The checks that boot a game were run on both test packs. They found that every reply about JEI's reload count was refused, so a recipe was not captured again after `/reload`; the reply is accepted now, and `perf/f40-check.mjs` (7 of 7) and `perf/f41-check.mjs` (16 of 16) pass in the game. The fault came in on 2026-12-28 and was never released.
- Three check scripts were corrected: the theme jar check removes the pack copy it writes, the capture card check no longer counts type drawings as captures, and the capture check finds the game window by process id.
- What could not be run or judged is listed under [Pending checks and issues](/talia/audit/#pending-checks-and-issues).
- The chest has an icon without a game export. Its shape is held as numbers and painted with the chest texture from the vanilla jar, marked approximate, and the game's own icon replaces it once exported. Only the plain chest is drawn (Q250); the two checks that use it pass (27 of 27 and 31 of 31).
- The theme copy an older check run left in the 1.21.1 test pack was removed (Q251). `perf/guide-addons-check.mjs` (17 of 17) and `perf/guide-theme-jar-check.mjs` (13 of 13) pass on the pack itself.

## 2026-12-29

Two drawing changes that had waited for a picture check went in. Both were compared by script against the build from before them and no pixel differs. The suite gives 3,705 passed, 0 failed, 6 skipped on the commit alone.

- The structure viewer rebuilds only the part of its mesh that changed when the layer slider moves ([A4-034](/talia/audit/lower-spec-performance/)). A layer step on 87,808 blocks went from 43 to 26 ms, the same picture in all 38 shots.
- The quest theme preview paints in layers and repaints only the area that moves ([A4-064](/talia/audit/lower-spec-performance/)). The preview is the same in all 18 shots; its time was not measured.
- A quest reload asked through the companion right after a book loads is no longer refused ([A8-025](/talia/audit/features/)). The quests mod marks its own book unsaved while loading it, so the companion remembers what the book held after the load and lets the reload through while that still matches. A real unsaved edit is still refused. Checked in a real game on both versions.
- Crash triage has a Mixin suspects list after Suspects, for mods named in the exception message or mixing into the frame that threw when the crash is a mixin failure, each with its reason ([A1-036](/talia/audit/build-and-release-pipeline/)). The crash check now matches the Python reference on 259 of 259 files, up from 247.
- A tag with a missing required entry keeps its members and says the game drops it and which entry is missing, marked as a guess when the game has not exported its registry ([A2-043](/talia/audit/data-pipelines/)).
- The reward tables open without waiting for the index, and Delete is held until the index is built, in the view and in the main process ([A4-074](/talia/audit/lower-spec-performance/)). First rows showed 5 ms after the click in the built-copy check, where the first open on the largest pack had taken 26.8 s.
- The quest board and the skill board zoom on the same smooth curve with a 4 px drag start, each with its own limits ([A3-071](/talia/audit/repeated-code/)). Edit in pack marks switched-off resource packs with a dimmed "(off)" ([A7-043](/talia/audit/uniformity/)).
- This wave was checked in a built copy on a throwaway pack, 9 checks of 9, and the suite gives 3,740 passed, 0 failed, 6 skipped on the commit alone.
- Four findings were spec edits: the status table, an entry for Quest Review, the MCP tools no entry named, and the channels the developer trace leaves out ([A8-001](/talia/audit/features/), [A8-002](/talia/audit/features/), [A8-007](/talia/audit/features/), [A9-154](/talia/audit/standards/)).
- Five look changes that had waited for the owner's eye went in, each as a commit of its own with the full suite passing on it (3,749 to 3,758 passed, 0 failed, 6 skipped). One segmented control draws all 39 pick-one rows, with a grey fill and an accent border on the chosen option ([A3-054](/talia/audit/repeated-code/)). Every sidebar has one filter box and one loading and empty line, 22 px high like a tree row ([A3-058](/talia/audit/repeated-code/)). Tooltips share one colour rule and item slots one bevel ([A3-055](/talia/audit/repeated-code/)). The quest sidebar's right-click menu is the shared context menu ([A3-052](/talia/audit/repeated-code/)).
- The guide preview reads recipes through the same reader as the Recipes view, and a slot with several items shows the next one every 2 seconds on one clock with no pause on hover, as measured in both GuideMe jars ([A3-066](/talia/audit/repeated-code/)). Left: a note where GuideMe itself draws no recipe for a type, and recipe types other mods add support for.
- The Integrations menu gained rows for Configured Defaults, Default Options, Lithostitched, Tectonic and VillagerConfig, and the spec now says mods reached only through live tools get no row ([A8-006](/talia/audit/features/)).
- A test that failed once under load was traced to a 200 ms wall-clock boot limit in its own helper; with 64 load processes 7 of 10 runs failed on it. The limit is now 10 s except in the one test that ends by reaching it.
- Every dropdown takes one look, the open list is the app's own, and a closed dropdown is as wide as its longest entry, so it no longer changes width with the choice ([A7-029](/talia/audit/uniformity/)). Not checked: the light theme and a very long entry against the width cap.
- The performance harness's heap session no longer times out ([A1-039](/talia/audit/build-and-release-pipeline/)). A stall could leave its item search saved, so the reopened grid never had the rows the next step waits for. The same stall showed a small app bug, now fixed: a search typed or cleared within 300 ms of closing the item grid was lost.
- The index build was timed on the code of 2026-10-09 and on today's, back to back on one pack: ready at 40.2 s and 36.1 s, so the build to ready did not get slower in code ([A4-074](/talia/audit/lower-spec-performance/)). Two audits after ready did, by design: the jar audit takes 25.4 s where the old code takes 4.0 s, because the tag audit reads every class in every mod jar. The owner keeps that cost.
- Where the game's GuideMe draws no recipe for a type (stonecutting, smoking, campfire, or a mod's type nothing registers), the guide preview shows a note in its place, under the tag's fallback text, with links to the GuideMe Recipes Compat mod and its tracker ([A3-066](/talia/audit/repeated-code/)). The companion exports the recipe types the running game can draw, and the preview follows them: 4 guides and 109 types on the 1.21.1 test pack. Not seen in a 26.1.2 game, whose test pack has no GuideMe. The mod has a row in Integrations.
- The loot editor's typing cost was measured and needs no fix ([A4-062](/talia/audit/lower-spec-performance/)). On a table of 102 rows a keystroke takes 4 to 10 ms, and 15 to 38 ms with the CPU slowed four times. The finding is closed with those numbers.
- The full recipe conflict list yields once more before it joins its keys ([A5-016](/talia/audit/hot-paths/)). The median block on a repeat call went from 82 ms to 52 ms and the list is the same, byte for byte. The first call of a session still blocks 360 to 730 ms while the tag catalog builds, so the finding stays open.
- A test added after [A1-004](/talia/audit/build-and-release-pipeline/) was closed used private names in its fixtures, and the release gate reported 20 lines in it. The fixtures have invented names now and the gate reports none for that file.
- A silent install no longer merges old data into a data folder that holds other files and has no marker. It leaves both folders as they are. This was checked by reading the script. No installer was run, which the clean-machine run before the first release covers.
- A recipe slot that needs an item in several tags shows only the items in all of them ([A9-161](/talia/audit/standards/)). It used to cycle through every tag's items. A slot that leaves items out no longer shows them, and nested sets resolve too. This holds in the recipe cards, the recipe rows and the guide preview. A part that cannot be resolved keeps the old list.
- The silent install merge is filed as [A1-041](/talia/audit/build-and-release-pipeline/).
- The companion's trade export no longer makes maps when a modded villager sells one ([A8-014](/talia/audit/features/)). The finding had waited for a game with such a listing, and one test instance had it: an ore vein map trade that makes a new map each time it is asked. The export now skips a listing whose code makes maps or searches the world. In a real game the old export left 10 map files and the new one leaves none, and every other trade row is the same.
- The companion ran on a dedicated server for the first time, on both versions, and with a client joined to it. It loads and its operations work there. Two did not: reading a block and reading a region failed because they loaded a client-only class ([A9-162](/talia/audit/standards/)). Both are fixed and checked on the server and from a joined client. This also covers the run that [A7-017](/talia/audit/uniformity/) had left as compiled only.
- Icons follow the resource packs turned on in `options.txt` ([A2-045](/talia/audit/data-pipelines/)). Icon rendering had left them out, and three places ranked asset sources in three different orders. The order was measured from the KubeJS, loader and client jars of both versions, and icons, item names, guides and quest themes now share it. In the built app an icon follows a pack that recolours it, on, off and after an edit, once the pack is reindexed.
- The Override in pack message no longer says KubeJS assets load below every mod. The jars show they load above the mods. Whether the copy stays refused is asked in the interview.
- The first open of the recipe conflict list in a session blocked the window for about 720 ms while the tag catalog arrived from its worker ([A5-016](/talia/audit/hot-paths/)). The worker now sends it in parts and the catalog build yields, so the longest block is 119 ms. The list is the same, byte for byte.
- The jar read for the pack audit runs alongside tag collection instead of after it ([A4-074](/talia/audit/lower-spec-performance/)). On a fresh build of the largest test pack the audits finish at 40 s instead of 46 s, with the same finding counts.
- The performance harness has a new baseline from a full run, and the old one is kept ([A1-039](/talia/audit/build-and-release-pipeline/)). Against 2026-10-09: the index builds in 20.8 s instead of 31.8 s and an empty start takes 758 ms instead of 1,414 ms. A reopen takes 493 ms instead of 361 ms, and the audits after ready take 19.7 s instead of 9.9 s, which is the cost kept on purpose.
- The pack setup test passed 10 of 10 runs with 64 processes loading the CPU.
- The checks owed on the dropdowns ran. The light theme passes: contrast 11.2 closed, 10.6 in the list, 7.4 hovered and 5.9 selected, with nothing clipped. Two small changes they led to wait for a look.
- The pack checks that run after indexing no longer stall the window ([A4-075](/talia/audit/lower-spec-performance/)). The recipe cycle check held the main process for about 1.7 s in one stretch on the largest test pack. It now assigns each conversion once and runs in slices, as do the tag audit and the removed-recipe loop. The longest block is 130 ms, the audit output has the same hash, and the audits take 17.8 s instead of 19.0 s.
- [A5-016](/talia/audit/hot-paths/) is closed as fixed. The conflict lookup for one recipe and the raw material tree were measured at under 77 ms and 60 ms and left alone.
- Two findings are filed and stay open for a decision: the Tags sidebar's missing no-match line ([A7-044](/talia/audit/uniformity/)) and stray files that make a data folder count as mixed ([A1-042](/talia/audit/build-and-release-pipeline/)).

## 2026-12-28

Decisions. The findings still open each needed a call from the owner, so they were put to him as a set of questions, and the answers were built the same day. 33 more findings are fixed and 5 are closed. The suite gives 3,409 passed, 0 failed, 5 skipped, and the round was checked in a built copy and, for the companion, in a real game on both versions.

- Loot odds now follow the chest roller for alternatives, group and sequence entries ([A7-003](/talia/audit/uniformity/)). The parity check compares 57 tables against the Python reference and the 31 with a grouped entry against the roller.
- Item names in the index follow the resource packs enabled in `options.txt`, in the game's order ([A2-009](/talia/audit/data-pipelines/)).
- Discarding a draft takes one click everywhere and shows a notice with Undo ([A7-031](/talia/audit/uniformity/)). Every editor says up front when a save would be refused, through one shared banner ([A7-015](/talia/audit/uniformity/)).
- Settings can be saved after a bad value, with a backup and a notice that says what each setting accepts ([A9-067](/talia/audit/standards/)). An unreadable crash recovery file now shows a notice ([A9-042](/talia/audit/standards/)). Five settings that needed a hand edit have controls ([A8-008](/talia/audit/features/)).
- Radius and spacing values are tokens, 1,127 declarations in all, and resolving the tokens gives back the original stylesheet byte for byte ([A7-007](/talia/audit/uniformity/)). No duration or easing repeats often enough to earn a motion token.
- `npm run check` now lints: the React hooks rules, unused locals and parameters, and unused exports ([A1-010](/talia/audit/build-and-release-pipeline/), [A6-034](/talia/audit/unused-code/), [A1-032](/talia/audit/build-and-release-pipeline/)). 82 effects were rewritten to satisfy the hooks rule and about 1,000 unused `export` keywords were removed. The git hooks are tracked with an install script, a staged file with a space in its name is checked, and a push runs the whole check ([A1-024](/talia/audit/build-and-release-pipeline/), [A1-009](/talia/audit/build-and-release-pipeline/)).
- The companion's in-game text comes from a language file, 160 keys ([A7-019](/talia/audit/uniformity/)). Its test-only hook is behind a system property ([A6-006](/talia/audit/unused-code/)).
- Removed, each approved by name: the carry-over from the app's former name ([A8-004](/talia/audit/features/)), the separate reward builder view, whose builder moved into the reward form ([A8-005](/talia/audit/features/)), the three old builder sidebars ([A6-027](/talia/audit/unused-code/)), four IPC channels nothing called ([A6-021](/talia/audit/unused-code/), [A6-033](/talia/audit/unused-code/), [A6-042](/talia/audit/unused-code/)), and a setting and a version table column nothing read ([A6-036](/talia/audit/unused-code/), [A6-016](/talia/audit/unused-code/), [A6-002](/talia/audit/unused-code/)). The generated schema files moved under the tests as snapshots ([A6-041](/talia/audit/unused-code/)).
- The mod the assistant tools drive is public, so it has a spec entry and an Integrations row ([A8-003](/talia/audit/features/)).
- Closed by decision: worker thread messages are exempt from the schema rule ([A9-119](/talia/audit/standards/)), the version table holds only names that differ between versions ([A9-153](/talia/audit/standards/)), and changelog headings get dates from 1.0.0 on ([A9-078](/talia/audit/standards/)). Closed as not a defect: [A9-090](/talia/audit/standards/) and [A3-007](/talia/audit/repeated-code/).
- Found by the built-copy check and fixed before the commit: a read-only generator showed a form validation message where the read-only reason belonged, and the new reward builder overlapped its own fields in the narrow quest panel.

Still open by decision until the release build: the About view's publisher, contact and privacy text ([A9-047](/talia/audit/standards/)).

The remainders. With the decisions in, the findings earlier rounds had left partly done were finished, and the defects the fix waves had met along the way were filed as findings of their own, 62 on this site. The suite gives 3,626 passed, 0 failed, 5 skipped. The wave was checked in a built copy and, for the companion, in a real game on both versions, and the three parity checks against the Python reference end clear.

- The parity checks earned their keep. Sorting every difference by cause, and checking a random sample by hand against the jars, showed two defects that had been in the app since October. On 1.21.1 the tag resolver dropped 976 item ids, because a mod that ships an `items` folder was read as using the newer item layout; that emptied tags and marked recipes dead. And some recipes showed a modifier or a mob as their output. Both are fixed and filed on the [data pipelines](/talia/audit/data-pipelines/) page. The other differences were the reference reading less than the game does, and the parity scripts now count each such cause by name, so anything unexplained still fails.
- Tags, names and recipes follow the game more closely, each change backed by the game's own code: load conditions on tag files are ignored, a removal reaches items that arrive through another tag, a pack's own renames beat mod names, and a recipe whose load conditions fail is left out.
- Repeated code: Items and Fluids share one grid ([A3-057](/talia/audit/repeated-code/)), the viewers share one viewport ([A3-016](/talia/audit/repeated-code/)), and about twenty more sets of copies were merged. Where copies differ on purpose the finding is closed with the difference written on it.
- Speed, with identical output: a repeat icon render went from 343 to about 9 ms on a 342-jar pack ([A4-052](/talia/audit/lower-spec-performance/)), colouring 23,165 block ids from 5.4 to 3.3 s ([A4-053](/talia/audit/lower-spec-performance/)), a warm quest text read from 63 ms to under 1 ms ([A4-058](/talia/audit/lower-spec-performance/)), and an 84-value skills patch from 13 to 1 ms ([A5-007](/talia/audit/hot-paths/)). Chroma key runs in a worker ([A4-048](/talia/audit/lower-spec-performance/)). The Explorer tree and the asset grid draw only the rows in view ([A4-031](/talia/audit/lower-spec-performance/), [A4-033](/talia/audit/lower-spec-performance/)).
- Views: list rows work from the keyboard ([A7-008](/talia/audit/uniformity/)), Escape clears filters ([A7-030](/talia/audit/uniformity/)), and failed reads show the error with Try again ([A9-052](/talia/audit/standards/), [A9-056](/talia/audit/standards/)).
- Crash recovery now keeps staged quest, reward table and loot edits and unsaved shop forms.
- The companion's refusals go through one path with replies unchanged ([A7-018](/talia/audit/uniformity/)), and the mod has a test source set of its own ([A9-088](/talia/audit/standards/)). The MCP test suites parse tool results against schemas where they used casts ([A7-038](/talia/audit/uniformity/)).
- The built-copy check found two faults in this wave before the commit: with the Explorer virtualised, Reveal in Explorer no longer scrolled to the file, and a shop currency name was lost on a pack whose resource pack the game loads without listing it. Both are fixed.

The larger pieces. Three jobs earlier rounds had left for their size. The suite gives 3,649 passed, 0 failed, 6 skipped, and the wave was checked in a built copy and in a real game on both versions.

- Structure views, structure shots and guide scenes build in a worker ([A4-015](/talia/audit/lower-spec-performance/)). A 1.35-million-block structure held the window for about 2 s and now holds it for about 0.15 s; a structure shot went from 1.8 s of main thread to 9 ms. The output matches the old path on three real structures for both versions, by hashes recorded before the change. Total time is about the same, and peak memory over three large views rose from 2.7 to 3.1 GB.
- The loot editor works out odds in a worker of its own ([A5-017](/talia/audit/hot-paths/)). It restarts after a crash and gets its tables again, so staged edits survive; the built-copy check kills it mid-session to prove that. Both loot parity checks still pass.
- The companion's two version trees were merged for the first time ([A3-001](/talia/audit/repeated-code/)). 48 of the 92 paired files and the lang file now exist once, calling a thin layer of 13 small classes per version. The in-game check was widened to call as much of the moved code as it could on both versions, since a merge like this fails at the first call, not at compile time. 32 pairs that differ more are left for later slices. The dedicated-server path and the paths for mods the test instances lack were compiled but not run.
- Found on the way and fixed: recipe captures on 26.1.2 were missing a field the app now checks for, reading the JEI layout failed with another recipe viewer installed, the Library view could stay on its last progress line after a build, and closing a pack logged an error from the quest rewards view.

Names and a second merge. The suite gives 3,656 passed, 0 failed, 6 skipped.

- IPC channels and events follow one written rule ([A7-035](/talia/audit/uniformity/)): a channel is the module, then a verb from a short fixed list, then the noun. 247 of 426 channels and 19 of 31 events were renamed by a map, and a test now keeps every declared channel matched to a handler and to the rule. A rename like this fails quietly when a listener keeps an old name, so the built copy was swept for every old name, and the renamed events were confirmed in the running app: twelve with the window reacting, three received with the listener read, and four by reading only.
- A second slice of the companion merge ([A3-001](/talia/audit/repeated-code/)): fourteen more files exist once, 62 of 92 in all. Differences the two versions have on purpose, such as gamerule names and entity reach, sit in the per-version layer. Both versions passed the in-game check, which now calls recipe capture, the exports, world creation, loot rolls, slot clicks and the player actions directly.

The entry file. Kept for last and done as a step of its own, so it can be tested before a release. The suite gives 3,675 passed, 0 failed, 6 skipped.

- The main entry file went from 2,312 lines to 12 ([A7-025](/talia/audit/uniformity/)). The wiring lives in 20 modules, none over about 320 lines. 34 services share one small lifecycle interface, and the order they run in at start, pack open, pack change and quit is written out in four lists ([A7-024](/talia/audit/uniformity/)).
- No visible change was intended, and the proof is the log. The build from before the split and the build after it were started side by side, and through cold start, pack open, switch, outside edits, close and quit they wrote the same lines in the same order. A unit test replays the recorded sequence of service calls and channel registrations, and fails when two quit steps are swapped.
- Checked in the running app as well: a pack switch with a terminal and a quest chapter open, quitting with unsaved work, a second instance, a broken settings file, and a build with an extension folder.

The last merge slice. The suite gives 3,684 passed, 0 failed, 6 skipped.

- The companion's two version trees now share every file that does not differ by game version ([A3-001](/talia/audit/repeated-code/)): 92 Java files and the lang file exist once. The 44 pairs left are the per-version layer itself, the mixins, whose targets or handler signatures differ, and four files that differ by 29 to 97 percent. Each has its reason written down, so the finding is closed as fixed.
- Merging showed three defects on 26.1.2 that 1.21.1 never had: recipe search returned ids in a wrapped form, a category asked of JEI was ignored, and leaving out catalysts did nothing. All three are fixed and were confirmed in game.
- Both versions passed the in-game check, which now also calls the icon export's consent question, the three exports, the recipe builder, block reads and writes, and inventory save and restore. 26.1.2 passed in one clean run; on 1.21.1 three new checks were wrong and passed once corrected.
- Closing a pack right after editing its files no longer logs audit errors: a queued audit was never cancelled.

Defects the checks met. None was a filed finding; each turned up while the day's work was being verified. The suite gives 3,692 passed, 0 failed, 6 skipped.

- A check reported the Shops tab missing on a real pack. The app was fine and the check was stale, but bringing it up to date showed a real cost: listing one folder of shop files walked the pack's whole data tree, about 24,000 files in one datapack. It now walks only the folders asked for, and the tab's first rows went from around 420 ms to under 100 ms.
- Quitting during an instance search or an audit, and removing a mod jar while the index was catching up, both logged errors for conditions that are expected. They are quiet now.
- The companion could not select the creative inventory's search, hotbar or inventory tabs. Fixing that showed a second defect: listing creative tabs before the creative screen had ever been opened left the game's own search empty for the session. Both are fixed and were checked in game on both versions.

The leads. Defects the earlier waves had only noted were worked through. The suite gives 3,711 passed, 0 failed, 6 skipped.

- The item list was wrong in both directions. On 1.21.1 it missed every item whose model sits in a subfolder: a reference pack gains 3,133 items, and 3,131 of them are in the game's own export. On 26.1.2 it counted leftover model files as items. The first rule written for that dropped one real item, which the built-copy check caught by comparing against the game's export, so the rule now keeps a model with no item definition only when the item has a name. 546 leftovers go and no exported item is lost.
- The library has a search index ([A4-050](/talia/audit/lower-spec-performance/)). Measured through the app's own call on 393,000 assets, a specific name went from about 330 ms to under 10 ms. Broad terms did not get faster, and the database doubles in size. The results are the same rows in the same order for every term tried.
- Discarding worldgen edits offers Undo. An inventory restore in the companion keeps the last five replaced inventories; the in-game check then showed a user could overwrite one by saving under its name, so those names are now refused.
- A resource pack below the mods no longer overrides a mod's names, and Edit in pack lists folders in the game's load order.

## 2026-12-27

The machine-fixture tests. Twelve tests had failed on the test machine since before the audit, all in suites that read real instances, jars and saves. Each was traced to its cause. The suite now gives 3,146 passed, 0 failed, 5 skipped.

- Nine failed because the files they describe had changed: loader versions moved, mod jars were updated, a save was gone, and a project rename left old paths in run records. Those fixtures were measured again from the real files ([A9-070](/talia/audit/standards/), [A9-071](/talia/audit/standards/), [A9-072](/talia/audit/standards/), [A9-075](/talia/audit/standards/), and [A9-074](/talia/audit/standards/) in part).
- Three were a real defect: with Lithostitched 1.8.1 a cellular function's minimum is lowered to a negative fallback value, and the worldgen preview's bounds did not count it. Fixed in the version table and the density code ([A9-073](/talia/audit/standards/)).
- A fixture that is missing now makes its test skip with a reason that names the file, where it used to fail ([A3-017](/talia/audit/repeated-code/)). A fixture row also skips when its file no longer holds the recorded value.
- Two tests had been passing while checking almost nothing. One now skips honestly, and the other checks each pack on its own.

Low findings. Seven sets of files were worked in parallel, and each finding was read again against the code as it now stands. 119 are fixed. The suite gives 3,274 passed, 0 failed, 5 skipped.

- Repeated code: where copies were plainly the same they now share one helper, 25 findings in all. Where the copies behave differently they were left and the difference is written on the finding. One merge fixed a defect: in Trading, marking offer 11 also marked offer 2 ([A3-072](/talia/audit/repeated-code/)).
- Views: twelve standards findings in the shell and top-level views are fixed ([A9-120](/talia/audit/standards/) to [A9-131](/talia/audit/standards/)), among them failed reads that now show the error and offer Try again. Also, the region view names the damaged chunks it left out ([A9-031](/talia/audit/standards/)).
- Speed, with identical output: asset paths 303 to 6 ms over 20,000 ([A5-013](/talia/audit/hot-paths/)), tag entries 9.2 to 0.36 ms over 158,000 ([A5-014](/talia/audit/hot-paths/)), a repeat skills read 147.5 to 38.9 ms ([A4-027](/talia/audit/lower-spec-performance/)), and shell detection no longer blocks the window for 210 ms ([A4-060](/talia/audit/lower-spec-performance/)).
- Uniform behaviour: every right-click menu uses the shared menu ([A7-012](/talia/audit/uniformity/)), more rows and tabs work from the keyboard ([A7-008](/talia/audit/uniformity/), in part), and opening another pack clears what the last one left in the builder lists ([A7-009](/talia/audit/uniformity/)).
- Companion, compiled for both versions and not run in a game: screenshots are saved off the render thread ([A4-044](/talia/audit/lower-spec-performance/)), and files are replaced whole so a crash mid-write cannot cut them short.
- Left open: restyles that need someone to look at the result, merges where the copies differ, and findings whose fix is a spec edit or a choice for the owner. Each says which on its page.

Low findings in the tests. 18 are fixed: repeated scaffolding in the suites moved onto shared helpers for temp folders, zip and region builders, write services and loot fixtures, with no test removed or renamed. Two findings look wrong on a second read ([A5-015](/talia/audit/hot-paths/), [A6-040](/talia/audit/unused-code/)) and stay open for the owner to close.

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

Main-process stalls, first batch. The performance harness ran once before this wave. Its numbers were taken under load from other programs, so they are not a new reference. A back-to-back run of the commit from before this session and the current one gave the same figures, so the earlier waves did not slow the app down. Each fix below returns the same output as before, pinned by a test. Timings are from small scratch scripts, not from the running app.

- [A4-001](/talia/audit/lower-spec-performance/): unordered ingredient matching uses augmenting paths. 12 slots went from 9,175 ms to 0.03 ms, and it agrees with the old code on 6,000 random cases.
- [A4-002](/talia/audit/lower-spec-performance/): `world_scan` runs as a worker task that parses one chunk at a time.
- [A4-003](/talia/audit/lower-spec-performance/): `quests_replace` loads the quest book once per pass. 1,040 ids went from 14,412 ms to 130 ms on a synthetic book.
- [A4-004](/talia/audit/lower-spec-performance/): the recipe lookup mounts cards only in an open section, 50 at a time. Not measured.
- [A4-008](/talia/audit/lower-spec-performance/): the launch watcher lists only Java processes, through the process worker, and polls less often after two minutes. Not measured.
- [A4-018](/talia/audit/lower-spec-performance/): the IPC trace redacts inside its size-limited walk. A 50,000-row result went from 27.56 ms to 0.27 ms.
- [A4-024](/talia/audit/lower-spec-performance/): the recipe conflict scan and the raw material tree yield in slices. Block length not measured.
- [A4-028](/talia/audit/lower-spec-performance/): the biome report is parsed once per file and again when the file changes. A cached read takes 0.02 ms against 11.32 ms.

Main-process stalls, second batch. Same rules as the first: same output pinned by a test, timings from scratch scripts.

- [A4-021](/talia/audit/lower-spec-performance/): undo capture hashes, compresses and stores its copies off the main thread. On a synthetic 256 MB file the longest main-thread gap went from 1,752 ms to 83 ms. Reading the file and undo itself are still synchronous.
- [A9-005](/talia/audit/standards/), fixed by the same change: undo copies are not collected while a transaction or folder capture is open.
- [A4-012](/talia/audit/lower-spec-performance/): loot odds are enumerated in a worker, one mask at a time. The loot parity check is clear on 88 tables. The loot editor still runs the maths on the main thread.
- [A4-019](/talia/audit/lower-spec-performance/), [A4-049](/talia/audit/lower-spec-performance/): launcher files are parsed once and reused until they change, and discovery for the Welcome screen runs in a worker. A repeat discovery takes 10 to 12 ms against 400 to 440 ms. Issues, the mod library and the MCP pack picker still discover on the main thread.
- [A4-007](/talia/audit/lower-spec-performance/), [A4-039](/talia/audit/lower-spec-performance/): the Content Sync plan runs in a worker, and its choices survive a tab switch.
- [A4-026](/talia/audit/lower-spec-performance/): the second client's config folder is copied in a worker. Not timed.
- [A4-005](/talia/audit/lower-spec-performance/), [A4-047](/talia/audit/lower-spec-performance/): the companion's block search runs in slices of about 25 ms per server tick. Compiled for both versions, not run in a game.

Shared helpers, first batch. Each merge had tests pinning what the copies did before it, and the same tests pass after.

- [A3-011](/talia/audit/repeated-code/): sixteen more writers use the shared atomic-write helper. Two keep their own rename on purpose: the workspace states write, and the decompiler download.
- [A3-010](/talia/audit/repeated-code/): the three builder draft stores are one class and the three preset saves one function. File names and formats are unchanged.
- [A3-012](/talia/audit/repeated-code/): one `isInside(parent, child)` replaces two with opposite argument order. No call had its arguments reversed.
- [A3-009](/talia/audit/repeated-code/): one undo function for agent changes replaces six copies.
- [A3-008](/talia/audit/repeated-code/): one load-condition evaluator. A file behind a condition it can't evaluate is now kept in the cases where one of the old evaluators dropped it.
- [A3-003](/talia/audit/repeated-code/), [A3-005](/talia/audit/repeated-code/): one reader of installed mod ids, which parses each jar's manifest and counts bundled jars. Each jar is opened once where it was opened twice.
- [A3-017](/talia/audit/repeated-code/), in part: all 30 corpus suites load the fixtures manifest through one loader, with the same results test by test. The skip for a missing fixture is not added yet, so the finding stays open.

Unused code. Every name was searched for again before it was removed, since about 80 fixes had landed after the audit. 545 lines went across 80 files, and no feature was removed.

- 30 of the [unused code](/talia/audit/unused-code/) findings are fixed: dead exports and helpers in the main process, unused components, styles and 17 unused shared types in the renderer, two unused pieces in both companion trees, one dead live op and the `chokidar` dependency.
- Where a removed function had tests of its own, those tests went with it or were pointed at the path the app uses. Code that corpus tests or the parity harness still use was kept.
- 10 findings stay open, each with its reason on the audit page. Five wait for the owner because they would remove an IPC channel, a test hook an acceptance check uses, or views that saved layouts can still open.

The last three high findings. Checked by typecheck and the unit tests. The companion changes compile for both versions and were not run in a game.

- [A9-011](/talia/audit/standards/): crash recovery clears from the held file only the documents it restored. One that fails stays kept, and a notice says where its text is.
- [A2-001](/talia/audit/data-pipelines/): the companion's icon and entity exports write to a staging folder and replace the last export only on success.
- [A2-002](/talia/audit/data-pipelines/): on 1.21.1 the trade export describes treasure map trades from their fields and never runs them, so no map data is created in the open world. The other listings are sampled in 10 ms slices per tick.

Medium findings, first round: the renderer views and the main-process core. Six sets of files were worked in parallel, and each finding was read again against the code as it stood after the earlier waves. 39 are fixed. 21 stay open, each with what was done and what is left on its audit page.

- Quest files: saving keeps unknown escapes ([A9-003](/talia/audit/standards/)), and one reader serves the views and the editor ([A3-006](/talia/audit/repeated-code/)). It follows the game's parser, and 7 of 5,479 quest files on the test machine read differently, all matching the game.
- Index and jars: jar audit facts are stored per jar ([A2-007](/talia/audit/data-pipelines/)), 14.7 s scanned against 150 ms from the store on a 533-jar pack. Unchanged jars are opened once per process ([A2-008](/talia/audit/data-pipelines/)), and unreadable files are listed as skipped ([A2-010](/talia/audit/data-pipelines/)).
- Speed, with identical output: the mod library scan went from 13.1 s to 1.3 s ([A4-010](/talia/audit/lower-spec-performance/)), storing 2,000 classes from 26 s to 56 ms ([A4-011](/talia/audit/lower-spec-performance/)), and the structure viewer's translucent sort from 23.8 to 2.5 ms per frame ([A4-035](/talia/audit/lower-spec-performance/)).
- Unsaved work: NBT and chunk edits are kept for crash recovery ([A9-012](/talia/audit/standards/)), a rename moves open tabs and unsaved text ([A9-051](/talia/audit/standards/)), and generator and spawner drafts are saved when their tab is left ([A9-053](/talia/audit/standards/), [A7-014](/talia/audit/uniformity/)).
- Uniform behaviour: every view opens from a command ([A7-006](/talia/audit/uniformity/)), list rows work from the keyboard in the top-level views ([A7-008](/talia/audit/uniformity/), in part), and stored times show in local time ([A7-010](/talia/audit/uniformity/)).
- Left for the owner: [A7-003](/talia/audit/uniformity/) (loot odds for grouped entries, where the fix breaks the parity reference and was backed out), [A2-009](/talia/audit/data-pipelines/), [A9-047](/talia/audit/standards/) and [A7-007](/talia/audit/uniformity/).
- A check in a built copy passed 18 of 18 on the quest board and its menus, the structure viewer, an NBT edit with discard and crash restore, the palette, the new view commands, a rename and the worldgen viewer. Not checked there: chunk edit recovery, damaged region files, the virtualised loot and issue lists, the terminal boundary and keyboard rows outside Tags.

Medium findings, second round: the services, the MCP server and shared schemas, the companion mod, and the build and release tooling. 44 are fixed and 10 stay open with their reason. The built app passed its five check scripts afterwards (76 checks).

- Saved files: an undo journal ([A9-039](/talia/audit/standards/)), a hidden-problems list ([A7-005](/talia/audit/uniformity/), [A9-066](/talia/audit/standards/)) and a settings file with one bad value ([A9-067](/talia/audit/standards/), in part) are no longer wiped or reset when they can't be read. Themes and the other records still written in place are written safely ([A9-045](/talia/audit/standards/)).
- One code path where there were several: quest edits and reward tables save through one guarded pipeline ([A3-015](/talia/audit/repeated-code/)), a missing `pack.mcmeta` is made by one helper ([A3-013](/talia/audit/repeated-code/)), and the check scripts share one game socket client ([A3-021](/talia/audit/repeated-code/)).
- Version dialect: the quest editor reads a version table column where it compared against a version string ([A7-013](/talia/audit/uniformity/)).
- MCP: tools that write or act refuse an unknown argument and name the valid ones ([A9-062](/talia/audit/standards/)).
- Speed, with identical output: companion status calls went from 1,487 to 130 ms per 100 on a 533-jar pack ([A4-020](/talia/audit/lower-spec-performance/)), guide checks from 226 to 18 ms ([A4-022](/talia/audit/lower-spec-performance/)), and a repeat jar listing from 300 to 24 ms ([A5-001](/talia/audit/hot-paths/)).
- Companion, compiled for both versions and not run in a game: failures are logged ([A9-019](/talia/audit/standards/)), an icon export with a failed write keeps the last icons ([A2-005](/talia/audit/data-pipelines/)), an inventory restore keeps a copy of the current one ([A9-023](/talia/audit/standards/)), and direct extract on 26.1.2 uses the right slots ([A9-022](/talia/audit/standards/)).
- Build and tooling: the package ships only the built-in presets ([A1-006](/talia/audit/build-and-release-pipeline/)) and 6.3 MB of unpacked native modules where it shipped 37 MB ([A1-007](/talia/audit/build-and-release-pipeline/)). A build stops on a missing or wrong-version companion jar ([A1-008](/talia/audit/build-and-release-pipeline/)). Publishing runs the typecheck and tests first ([A1-022](/talia/audit/build-and-release-pipeline/)), and check scripts exit non-zero on failure ([A1-015](/talia/audit/build-and-release-pipeline/) to [A1-017](/talia/audit/build-and-release-pipeline/)).
- Left: merging the two companion version trees ([A3-001](/talia/audit/repeated-code/), [A3-002](/talia/audit/repeated-code/)) is large. CI ([A1-009](/talia/audit/build-and-release-pipeline/)) needs a remote, and a linter ([A1-010](/talia/audit/build-and-release-pipeline/)) waits for the owner.

## 2026-12-25

The [audit](/talia/audit/) was read-only and made no changes to the app.
