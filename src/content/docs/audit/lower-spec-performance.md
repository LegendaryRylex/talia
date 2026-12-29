---
title: "Lens 4: Lower-spec performance"
description: "Audit findings on performance pitfalls on a lower-spec machine (4-core CPU, 8 GB of RAM, integrated graphics, hard disk)."
sidebar:
  label: "4. Lower-spec performance"
  order: 5
---

Performance pitfalls on a lower-spec machine (4-core CPU, 8 GB of RAM, integrated graphics, hard disk). This page lists 74 findings, 4 of them added during the fix session. Every finding from the audit itself was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## High severity

### A4-002: world_scan inflates and parses up to 8192 chunks on the main process

**Status: fixed 2026-12-26; the old path was not timed** · Severity high · Effort medium · Risk medium

- Where: `app/src/main/mcp/worldTools.ts`
- Claim: world_scan reads each region file with readFileSync and inflates and NBT-parses every chunk of it into one array, synchronously on the main process, so the window freezes for the whole scan and the 8192-chunk cap is tested only after a whole file is parsed.
- Evidence: worldTools.ts world_scan loops over up to SCAN_FILES=64 files calling chunkRoots, which holds all parsed roots of a file (up to 1024) at once; no worker job is used. the large test pack the performance harness measures has 297 region files, 192,842,994 bytes, the largest 16,068,608. Not timed.
- Rule: expected practice: a long synchronous parse runs in a worker, because the main process is the window thread and a lower-spec machine has 8 GB of RAM.
- Proposed change: Run the scan as a worker job that walks chunks one at a time and returns only the counts.

### A4-003: quests_replace re-reads and hashes the whole quest book once per book object

**Status: fixed 2026-12-26; 1,040 ids went from 14,412 ms to 130 ms on a synthetic book** · also lens 5 · Severity high · Effort small · Risk medium

- Where: `app/src/main/mcp/writes.ts`
- Claim: questsReplace calls questEdits.inspect for every chapter, quest, task and reward, and each inspect reads every quest file from disk and hashes all of them synchronously on the main process.
- Evidence: services/questEdits.ts #run calls #context (readQuestSources: readFileSync of data, groups, chapters, reward tables and lang files) and #stamp (sha1 of all text) before it can hit its cache. writes.ts bookTargets feeds every id to the loop when no chapter or ids are given. Measured on the large test pack the performance harness measures: 84 quest files, 5,577,937 bytes, about 9,600 id lines in chapters, so one call can mean thousands of full re-reads of 5.6 MB. Not timed.
- Rule: expected practice: a book-wide search loads the book once; synchronous work on the main process freezes the window (the recorded performance pass says the same of the main process).
- Proposed change: Give QuestEdits a method that loads the sources once and returns a draft to inspect many ids from, and use it in questsReplace and setManyFields.
- Speed-up argued from complexity, not measured.

### A4-004: Recipe lookup mounts every recipe card, including in the closed section

**Status: fixed 2026-12-26; not measured** · Severity high · Effort medium · Risk low

- Where: `app/src/renderer/src/views/analysis/RecipesView.tsx`
- Claim: The 'What uses it' section renders one full RecipeCard per recipe even when it is closed, with no limit, so looking up a common item mounts every card and starts their capture, layout and tag requests.
- Evidence: RecipesView.tsx maps data.uses and data.makes without a cap; kept.tsx Fold renders its children inside &lt;details&gt; whether open or not; packAnalysis.ts recipesFor returns every matching recipe. Each card mounts useRecipeCapture, useRecipeLayout, slots with useCandidates and a tooltip DOM, and multi-item slots rerender every second (useBeat). The number of uses of a common item was not measured; the perf runs' large instance has 533 mods and 48,350 items (the recorded performance pass).
- Rule: expected practice: long lists on a low-spec machine are paged or virtualised, and hidden sections do not mount their rows
- Proposed change: Mount section children only when open and page the cards (first 50, show more), as TagView Members pages members.

## Medium severity

### A4-001: Unordered ingredient matching is factorial and can freeze the window

**Status: fixed 2026-12-26; 12 slots went from 9,175 ms to 0.03 ms in a scratch timing** · Severity medium · Effort small · Risk medium

- Where: `app/src/main/core/recipes/inputOverlap.ts`
- Claim: Comparing two unordered recipes that share all ingredients but one takes factorial time in the slot count, on the main process.
- Evidence: Ran keysMeet from a scratch script on two keys of n slots (n-1 equal, last differing): 8 slots 8 ms, 9 38 ms, 10 390 ms, 11 4,411 ms, 12 58,700 ms. listsMeet backtracks over every assignment. overlappingPairs is called from PackAnalysis.#fileConflicts (services/packAnalysis.ts), which is constructed in main/index.ts. Whether a pack on this machine has such a pair was not checked.
- Rule: expected practice: analysis over pack data must be polynomial; a modded unordered recipe with 10 or more slots is enough to stall the app.
- Proposed change: Replace the backtracking with augmenting-path bipartite matching, with a test at 30 slots.

### A4-005: blocks.find scans up to 1,089 chunks in one server task

**Status: fixed 2026-12-26; compiled for both versions, not run in a game and not timed** · Severity medium · Effort medium · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/LiveQueries.java`
- Claim: A block search runs entirely in one server-thread task with no time budget, so a common block over a large radius freezes the game, and it keeps running after the request has timed out.
- Evidence: MAX_RADIUS = 256 gives a 33 x 33 = 1,089 chunk box; every section that may hold the block is walked, 4,096 states each, with a states.merge and priority queue work per hit, plus six neighbour reads and a new MutableBlockPos per hit when touching is set. Live.onServerThread gives up after 20 s but leaves the task queued and running. WorldgenOps in the same mod slices its work with a 45 ms per tick budget. Not timed. The 26.1.2 LiveQueries is the same code.
- Rule: expected practice: work on the game thread is sliced by a time budget
- Proposed change: Split the scan into per-tick slices with a deadline (as WorldgenOps.tick does), or cap the radius lower and report what was left unscanned.

### A4-006: Raw-material tree has no node budget and grows exponentially with depth

**Status: fixed 2026-12-26** · also lens 5 · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/audit/recipeGraph.ts`
- Claim: TreeBuilder expands every slot of every intermediate again on each occurrence, with only a path-cycle check and a depth limit, on the main process.
- Evidence: No memo and no node cap in visit(); shared/mcp.ts allows depth 1 to 64 (default 16) and packAnalysis.recipesTree calls graph.tree() directly. With k distinct or repeated inputs per step the node count is up to k^depth: 9 slots over 8 steps is 43 million nodes. Not run.
- Rule: expected practice: work driven by a request parameter is bounded so it cannot freeze the window
- Proposed change: Cap the number of nodes (mark the rest as a 'depth' leaf) and accumulate totals per item instead of re-expanding identical subtrees; round crafts once per item total.
- Speed-up argued from complexity, not measured.

### A4-007: Content sync reads every pack and library entry synchronously on main

**Status: fixed 2026-12-26; the 1,213 ms draft on 945 entries runs in a worker, building the writes still runs on main** · also lens 5 · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/contentSync/syncSources.ts`
- Claim: Planning and applying a content sync read hundreds to thousands of small files with readFileSync on the main process.
- Evidence: readEntryFolder loops readdirSync, statSync and readFileSync over the pack folder and the library folder; services/contentSync.ts calls draftSync from plan() and again from apply() with no worker. A perf-harness instance holds 945 pack entry files, so about that many again from the library. the recorded performance pass states that synchronous main-process work freezes the whole window; this path is not in it. Not timed.
- Rule: expected practice: bulk file reading runs off the UI thread
- Proposed change: Run readSnapshot and planBuckets as a worker job, or read with fs/promises in bounded batches.
- Speed-up argued from complexity, not measured.

### A4-008: Launch watcher spawns PowerShell on the main thread every 2 s

**Status: fixed 2026-12-26; not measured, and after 2 minutes the watcher polls every 5 s** · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/instances/launcherClose.ts`
- Claim: While the game boots, closeLauncherWhenBooted spawns PowerShell from the main process every 2 seconds for up to 10 minutes and lists every process on the machine.
- Evidence: POLL_MS = 2000 and WATCH_MS = 10 minutes; main/index.ts calls closeLauncherWhenBooted directly. gameGuard.ts states that starting a process blocks the calling thread, which can take seconds under load, and index.ts moves that listing to a worker with runProcessListsWith; this lister bypasses it. The stall was not measured.
- Rule: expected practice: nothing that can block runs repeatedly on the main thread, least of all while the game is loading on the same 4 cores
- Proposed change: Run the listing in the process worker, filter to java processes until the game is seen, and back the interval off.

### A4-009: First-read guess compiles a regex per mod name per issue

**Status: fixed 2026-12-26; 1,280 to 521 ms on synthetic input** · also lens 5 · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/issues/readGuess.ts`
- Claim: guessRead builds and runs a new regular expression for every name of every mod against title and body of each unread issue, in the main process.
- Evidence: guessMod loops all mods, up to three names each, with two mentions() calls that each construct a RegExp; services/issues.ts #guessReads loops all unread issues synchronously. With 533 mods that is about 3,000 regex builds and scans per issue.
- Rule: expected practice: precompile or prefilter inside nested loops
- Proposed change: Lower-case the text once, skip names that are not substrings, and cache the compiled patterns per mod list.
- Speed-up argued from complexity, not measured.

### A4-010: Mod library reads whole jars to get a manifest

**Status: fixed 2026-12-26; 13.1 s to 1.3 s on 533 jars** · also lens 5 · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/library/jarSurvey.ts`
- Claim: readJarHead loads each jar of up to 512 MiB fully into memory to read its manifest and nested-jar list.
- Evidence: openJar uses readFile for any jar up to IN_MEMORY_LIMIT; readJarHead goes through it, and survey reads the same jars again. A 533-jar test pack holds 1,236 MiB of jars (measured by file size), read in full on a first build by several workers at once.
- Rule: expected practice: random-access reads for a few entries, especially on a hard disk with 8 GB of RAM
- Proposed change: Use ZipArchive.open (central directory plus the entries needed) for the head pass and keep whole-file loading for the survey only.
- Speed-up argued from complexity, not measured.

### A4-011: Storing decompiled classes scans the whole search table per class

**Status: fixed 2026-12-26; 26 s to 56 ms storing 2,000 classes** · also lens 5 · Severity medium · Effort small · Risk medium

- Where: `app/src/main/core/library/libraryDb.ts`
- Claim: Every stored class deletes its old search row by unindexed columns, so storing a mod costs classes times total stored sources, on the main thread.
- Evidence: source_text is fts5(mod UNINDEXED, name UNINDEXED, source), so DELETE WHERE mod and name is a full scan; storeDecompiled runs it once per class and services/modLibrary.ts decompile calls it on the main thread. dropMods also scans it once per mod. The five largest jars of a 533-mod test pack hold 2,029 to 3,624 top-level classes each.
- Rule: expected practice: indexed deletes; no quadratic work on the main thread
- Proposed change: Give decompiled rows an integer key used as the FTS rowid (external-content table), delete by rowid only when a row existed, and store from a worker.
- Speed-up argued from complexity, not measured.

### A4-012: Loot odds enumerate up to a million condition masks on the main thread

**Status: fixed 2026-12-26; loot parity clear on 88 tables, the loot editor still runs the maths on main** · also lens 5 · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/loot/lootOdds.ts`
- Claim: A pool with many chance-gated entries is enumerated as 2^n masks, repeated per entry, and above 20 such entries the whole table report throws.
- Evidence: conditionMasks builds 1 &lt;&lt; n masks, each with a copy of the entry array; buildReport calls it through perRollShareOf, pickChance (once per entry) and expectedDropCount with no cache of the masks. services/packAnalysis.ts lootOdds calls computeTableOdds on the main thread. n = 20 gives 1,048,576 masks per pass.
- Rule: expected practice: cost bounded for any pack input, and a degraded answer instead of a failure
- Proposed change: Compute masks once per pool, fall back to an approximation flagged inexact above a small n, and run odds in a worker.
- Speed-up argued from complexity, not measured.

### A4-013: Quest id line numbers are computed by rescanning the file for every id

**Status: fixed 2026-12-26; not timed** · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/quests/questBook.ts`
- Claim: locateIds calls lineAt once per id, and lineAt copies and splits everything before it, so parsing a chapter is quadratic.
- Evidence: lineAt does text.slice(0, offset).split('\n'). the recorded performance pass records a largest chapter of 275 KB with 2,000+ elements: about 2,000 ids times an average 137 KB prefix is roughly 270 MB of string work per parse of that file. parseFile caches by text, so it is paid on first load and after each change to the file. Not timed.
- Rule: expected practice: position lookup in a parser is a single pass.
- Proposed change: Collect newline offsets once and binary-search them, or count lines incrementally across the matchAll.

### A4-014: Every git status read also diffs all modified files twice

**Status: fixed 2026-12-26; not timed** · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/release/git.ts`
- Claim: readStatus runs two whitespace-ignoring git diffs whenever a file is modified, including for the status bar, which refreshes after every file change.
- Evidence: readStatus spawns rev-parse, status --untracked-files=all, rev-parse MERGE_HEAD and then two 'git diff HEAD --name-only' runs over the working tree. StatusBar.tsx re-reads git.status 1 s after each files.changed or git.changed event, and it does not use the whitespace field. Not timed.
- Rule: expected practice: background refreshes do only the work their view shows.
- Proposed change: Make the whitespace pass an option used by the Changes view, or cache it by file mtime.

### A4-015: Structure scenes and shots are built on the main thread

**Status: fixed 2026-12-28: structure views, shots and guide scenes build in a worker; a 1.35-million-block structure held the window about 2 s and now holds it about 0.15 s** · Severity medium · Effort large · Risk medium

- Where: `app/src/main/core/render/structureShot.ts`
- Claim: Opening the block model stack, building a structure scene and software-rasterising a shot all run in the main process, which freezes the window on large structures or packs.
- Evidence: index.ts constructs StructureScenes in the main process; StructureScenes.fromRoot calls buildStructureScene there, AssetStack's constructor walks folders with readdirSync, and renderStructureShot (size x 2 supersample, one object per visible face) is called synchronously by mcp/dataTools.ts, mcp/worldTools.ts and services/guideme.ts. app/.talia-data/logs record scene builds up to 235 ms (271,743 blocks) and one stack open of 12,298 ms for 529 jars (wall time, not all of it blocking). Shot time is not logged. the recorded performance pass does not list it.
- Rule: expected practice: CPU work of hundreds of milliseconds runs off the UI thread; a 4-core hard-disk machine multiplies these times
- Proposed change: Run scene build and shot rendering in a worker that keeps its own AssetStack, returning typed arrays.

### A4-016: Worldgen caches in every worker are never released

**Status: fixed 2026-12-26 for pack close; workers are not released when idle** · Severity medium · Effort medium · Risk low

- Where: `app/src/main/core/worldgen/preview.ts`
- Claim: Each pool worker that has run a preview keeps its terrain states, column memos and decoded saved chunks for the life of the app, and closing the pack does not free them.
- Evidence: Module-level caches: preview.ts cache (up to 9 built states) and savedTerrains (2 entries of up to 768 decoded chunks each, 8 KB per non-uniform section), state.ts memos (64 MB budget, checked only when a new memo is created, while each memo can later grow to about 8 MB) and noises, biomeSourceShapes.ts indexes. WorldgenLibrary.reset() clears main-process maps only, and a search of workers/ found no idle termination. index.ts:312 sizes the pool at up to 8 workers. Heap use not measured.
- Rule: expected practice: on an 8 GB machine memory held for one view should be released when the view or pack is closed
- Proposed change: Add a worker job that drops these caches and run it on workspace close and after the worldgen view has been idle, or let the pool retire idle workers that ran worldgen jobs; re-check the memo byte budget as memos grow.

### A4-017: Game detection starts new Windows processes every 10 s while a pack is open

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/index.ts`
- Claim: The 10 s poll bypasses the guard cache and runs tasklist every time, plus a PowerShell Get-CimInstance query whenever any Java process is running, for as long as a pack is open.
- Evidence: index.ts poll() calls gameStatus(0); core/instances/gameGuard.ts javaProcesses() runs tasklist and, if the output mentions java, starts powershell.exe with Get-CimInstance Win32_Process. There is no back-off when the window is hidden or unfocused. The cost is highest while the game itself is running on a 4-core machine. CPU cost not measured.
- Rule: expected practice: background polling is cheap and backs off; it should not compete with the game for CPU
- Proposed change: Run the PowerShell query only when the set of java PIDs from tasklist changes (cache the match per PID), and lengthen the interval while the window is not visible. Keep the on-demand maxAge 0 checks before writes and launches.

### A4-018: Developer-mode IPC trace deep-copies every whole result on the main thread

**Status: fixed 2026-12-26; a 50,000-row result went from 27.56 ms to 0.27 ms in a scratch timing** · Severity medium · Effort small · Risk low

- Where: `app/src/main/ipc/dispatcher.ts`
- Claim: With developer mode on, each IPC call copies its entire input and output through redactSecrets before toLoggable cuts it to 100 items and 16,000 characters.
- Evidence: dispatcher.ts traces redactSecrets(result.value); logging/redact.ts recurses through every array and object with no size budget (only depth 8); logging/log.ts toLoggable applies MAX_ITEMS 100 afterwards. index.items alone returns about 48,350 rows on a large test pack (count from the recorded performance pass). Developer mode is off in the shipped defaults. Time not measured.
- Rule: expected practice: tracing does bounded work; the house logging standard, What never to log (records are clipped so a log call cannot flood)
- Proposed change: Fold redaction into toLoggable (redact by key while it walks under its budget) so only the kept part of a value is visited.

### A4-019: Instance discovery parses every launcher manifest twice on the main thread

**Status: fixed 2026-12-26; a repeat discovery takes 10 to 12 ms against 400 to 440 ms** · also lens 5 · Severity medium · Effort medium · Risk low

- Where: `app/src/main/ipc/handlers/app.ts`
- Claim: instances.discover (run when the Welcome view mounts) and crash.newest scan all launcher instances synchronously on the main process, reading each manifest twice.
- Evidence: handlers/app.ts and handlers/pack.ts call findInstances() synchronously; core/instances/discoverInstances.ts calls detectInstance per instance; detectInstance.ts reads minecraftinstance.json in layoutOf and again in fromCurseForge with readFileSync and JSON.parse. Measured file sizes on this machine: 13 CurseForge instances, 23.1 MB of manifests, largest 3.3 MB, so about 46 MB is parsed per call. Time not measured.
- Rule: expected practice: large synchronous file parsing does not run on the Electron main thread, which freezes the window
- Proposed change: Run discovery in a worker task and cache each detection by manifest path, size and mtime; parse each manifest once per detection.
- Speed-up argued from complexity, not measured.

### A4-020: Companion export files are re-read and re-validated on every call

**Status: fixed 2026-12-26; 100 status calls with 533 jars went from 1,487 to 130 ms** · also lens 5 · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/services/companion.ts`
- Claim: Every companion status or export lookup synchronously reads and zod-parses manifest.json on the main thread, including once per entity portrait and once per command-builder keystroke.
- Evidence: companion.ts status() and #export() call readParsed with no cache; #stale then compares jar lists with removed = filter over now.some (quadratic in jars). EntityViews.view() calls companion() (status) for every entity and EntityPortraitCache.portraits() calls view() for each uncached entity. CommandBuilder.#ready() calls liveCommands() (manifest read) on each analyze, and readNbt calls liveEntityNbt() (manifest plus entity_nbt.json). Manifests in test packs on this machine are 29 to 291 KB and entity_nbt.json up to 558 KB. Not timed.
- Rule: expected practice: parse a file once and reuse it until its mtime or size changes, as entityViews.ts already does for entities.json
- Proposed change: Cache the parsed manifest and the other export files by (path, mtime, size) inside Companion, compute staleness once per mods/ listing with a Set, and pass one status object through a portrait batch.
- Speed-up argued from complexity, not measured.

### A4-021: Undo capture reads and gzips up to 256 MB synchronously on the main thread

**Status: fixed 2026-12-26; longest main-thread gap on a synthetic 256 MB file went from 1,752 ms to 83 ms, the file read and undo itself are still synchronous** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/services/editHistory.ts`
- Claim: Deleting a folder or saving a large binary file reads, hashes and compresses it synchronously before the action proceeds, freezing the window for the duration.
- Evidence: editHistory.ts capture() uses readFileSync, captureTree() walks the folder with readdirSync/statSync/readFileSync and #store runs sha256, gzipSync and writeFileSync per file; DEFAULT_LIMITS.capture is 256 MB. files.trash() calls captureTree on any folder. When the folder is over the limit, the files read before the limit was reached have already been stored. Not timed.
- Rule: expected practice: bulk file reads and compression run off the Electron main thread
- Proposed change: Make capture and captureTree async (fs/promises with a worker for gzip), check the total size with stat before storing anything, and keep the existing limits.

### A4-022: Guide checks scan every recipe once per item a page refers to

**Status: fixed 2026-12-26; 200 items over 40,000 recipes went from 226 to 18 ms** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/services/guideme.ts`
- Claim: Asking whether an item is craftable runs a full pass over all recipes for each referenced item on the main process.
- Evidence: services/guideme.ts calls analysis.recipesFor(item) for each uncached item; packAnalysis.ts recipesFor loops over built.collection.recipes, builds rows for makes and uses, and tests every group and input, though only makes.some(loads) is used. Cost is items referenced times recipes; not measured.
- Rule: expected practice: a repeated membership question is answered from an index.
- Proposed change: Build an output item to loading-recipe set with the tag build and ask it, without building rows.

### A4-023: Saving any Markdown file rebuilds the guide index and rescans mod jar classes

**Status: fixed 2026-12-28: saving a pack page updates only that page's entry** · also lens 5 · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/services/guideme.ts`
- Claim: A change to any .md path in the pack drops the guide index and rebuilds it, rereading every jar guide page and decompressing every class of every jar that ships a guide.
- Evidence: guideme.ts noteChanges tests only the .md extension (README and changelog files included) and calls publish(), which calls #guides(). #guides runs extensionTags(jar) for each guide jar: every .class entry is read through ZipArchive.read, which inflates with inflateRawSync on the main thread. Only #guideMods is cached across rebuilds. Not timed.
- Rule: expected practice: results that depend only on jar contents are cached by jar size and mtime, and unrelated file changes rebuild nothing
- Proposed change: Gate noteChanges on isGuidePage or guideme_guides paths, cache extensionTags per jar stamp, and on a single page change update only that page's entry.
- Speed-up argued from complexity, not measured.

### A4-024: Recipe conflict scan and raw-material tree run unsliced on the main thread

**Status: fixed 2026-12-26; block length not measured** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/packAnalysis.ts`
- Claim: The conflict scan and recipesTree do their whole pass over all recipes without yielding, while the same class slices its other long passes for that reason.
- Evidence: #recipeConflicts() calls the synchronous #fileConflicts (conditions and removals per recipe, key parsing, overlappingPairs, union-find, a row per grouped recipe) after a single await turn(). recipesTree() calls the unsliced #graphOf although #graphInSlices exists. the recorded performance pass finding 4 measured a 1,007 ms block in the #graphOf path for the audits; the conflict scan itself was not measured.
- Rule: the project conventions 'Code rules': parsers and checks run in worker threads or the main process, never blocking the renderer; the file's own comment says long steps hand the event loop back.
- Proposed change: Use #graphInSlices in recipesTree and slice #fileConflicts the same way, or move the comparison to a worker.

### A4-025: Quest image dialog re-reads the whole quest book on every keystroke

**Status: fixed 2026-12-26; not measured** · also lens 5 · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/questImagery.ts`
- Claim: Each change of the image's namespace, folder or name reads every quest file synchronously on the main process.
- Evidence: target() calls #namespace(), which walks config/ftbquests/quests and readFileSync's every .snbt and .json5 file. renderer views/quests/ImageryView.tsx calls imagery.target from an effect on [place.namespace, place.folder, place.name] with no debounce, although the defaults it computes do not depend on the typed target.
- Rule: expected practice: no synchronous pack-wide reads per keystroke; on a hard disk this is a visible input stall.
- Proposed change: Compute the namespace once per dialog (only when target is null) or cache it until the quest files change.
- Speed-up argued from complexity, not measured.

### A4-026: Starting a second client copies the config folder on the main thread

**Status: fixed 2026-12-26; the new path was not timed** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/services/secondClient.ts`
- Claim: buildClientFolder copies the whole config folder with synchronous calls on the main process, freezing every window while it runs.
- Evidence: secondClient.ts launchSecondClient calls sweepClientFolders (synchronous recursive delete), buildClientFolder (cpSync) on the main process. In the large test pack the performance harness measures, config/ holds 2,854 files (33.9 MB); on a hard disk that many small-file copies take seconds. Not timed in this run.
- Rule: expected practice: heavy file work stays off the main thread (the recorded performance pass: synchronous work there freezes the window)
- Proposed change: Use fs/promises cp and rm (or a worker) for building and clearing client folders.

### A4-027: Every skill view or edit rereads every skill tree in the pack

**Status: fixed 2026-12-27; a repeat read of 30 categories went from 147.5 to 38.9 ms** · Severity medium · Effort medium · Risk low

- Where: `app/src/main/services/skills.ts`
- Claim: Opening one category, and every write, rereads and rechecks all categories of all sources only to collect their ids.
- Evidence: skills.ts category() calls state(), which for each category reads six files synchronously, parses them, runs the checks and calls #langFor, which lists the asset folders again (#langFiles) and stats every lang file. write() runs #find (folders and jar configs) and then category(), which repeats #find and calls state(). So one edit costs on the order of C x (6 file reads + lang folder scan) for C categories, on the main process.
- Rule: expected practice: reading one record should not rescan the whole set; cost grows with the pack and blocks the main process
- Proposed change: Collect category ids from the folder listing and config.json only, list lang files once per call, and cache parsed category files by mtime.

### A4-028: The 3.5 MB biome report is reparsed on the main thread on every catalog call

**Status: fixed 2026-12-26; a cached read takes 0.02 ms against 11.32 ms** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/worldgenLibrary.ts`
- Claim: The biome parameter report is read and JSON-parsed again each time the dimension list, save plan or a preview needs its biomes.
- Evidence: worldgenLibrary.ts #presetBiomes and #reportBiomes call JSON.parse(readFileSync(...)) with no cache. The overworld report in the dev data folder is 3,498,040 bytes. catalog() calls it through #dimensionBiomes for each preset dimension, savePlan() calls it again through #floorProblems and #cycles, and #knownClimates and #biomeSource use #reportBiomes. Parse time not measured.
- Rule: expected practice: cache a parsed file that does not change within a game version, and keep large parses off the main thread
- Proposed change: Cache the parsed entries and biome id list per report path (cleared in reset()).

### A4-029: Log triage mounts every distinct log line with no cap, collapsed or not

**Status: fixed 2026-12-26; not timed** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/CrashView.tsx`
- Claim: Opening a log with many distinct errors renders one list item per distinct line, including in sections that are collapsed.
- Evidence: digestLog in app/src/main/core/crash/crashDigest.ts returns lines: [...byKey.values()] for each of four buckets with no limit; LogBody maps all of b.lines to &lt;li&gt;, and the &gt;40 test only sets open={false} on Fold, which is a &lt;details&gt; that keeps its children mounted (app/src/renderer/src/kept.tsx). Not measured on a real log.
- Rule: expected practice: a list fed by a log of unbounded size is capped or virtualised, because a low-end machine stalls on tens of thousands of DOM nodes
- Proposed change: Cap the lines per bucket (for example 500, with the total already shown) and render a collapsed section's lines only once it is opened.

### A4-030: A hidden Search view reruns the whole search on every file change

**Status: fixed 2026-12-28** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/SearchView.tsx`
- Claim: Once a query has been typed, every files.changed event reruns the full search, jars included by default, even while another sidebar is showing.
- Evidence: shell/Sidebar.tsx keeps SearchView mounted with display:none when another view is active; SearchView.tsx subscribes to files.changed whenever query is non-empty and bumps nudge after 400 ms, and flags.jars defaults to true. The event's paths are not checked against include/exclude.
- Rule: expected practice: hidden views do no background disk work; refresh when shown
- Proposed change: While the view is hidden only mark results stale and rerun on show; on refresh skip jar search (jars do not change with a pack file) and ignore changes outside the include filter.

### A4-031: Pack loot tree and Explorer render every row, unvirtualised

**Status: fixed 2026-12-28: the Explorer tree is virtualised** · Severity medium · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/analysis/LootSidebar.tsx`
- Claim: The pack loot table tree starts with every folder open and renders every table, and Explorer renders every child of every expanded folder, each Explorer row holding three store subscriptions.
- Evidence: LootSidebar.tsx PackTree builds DOM rows recursively with folders open unless listed in 'closed' (empty at start), while AllTables in the same file and TagsView and StructuresView use useVirtualizer. Explorer.tsx Node maps all children and subscribes to layout twice and children once.
- Rule: expected practice: lists that grow with the pack are virtualised, as the other sidebars already are
- Proposed change: Flatten both trees into a row array and render them with useVirtualizer.

### A4-033: Library and issue lists put thousands of rows in the DOM at once

**Status: fixed 2026-12-28: the asset grid is virtualised** · Severity medium · Effort medium · Risk low

- Where: `app/src/renderer/src/views/library/LibraryModView.tsx`
- Claim: The library asset grid and the issues sidebar render every row, up to 5,000 image tiles and 2,000 issue rows, without virtualisation.
- Evidence: AssetGrid maps all assets (limit 5000 in LibraryModView, 2000 in LibrarySearchView) to a button with an img; IssuesSidebar maps every row (SIDEBAR_ROW_LIMIT = 2000 in shared/issues.ts) and re-renders them on each filter keystroke, also sending issues.sidebar over IPC per keystroke. NbtTree already uses @tanstack/react-virtual.
- Rule: expected practice: long lists are virtualised on a low-spec machine.
- Proposed change: Virtualise both lists with @tanstack/react-virtual as NbtTree does, and debounce the issues.sidebar report.

### A4-034: Every layer slider step rebuilds the whole structure mesh

**Status: fixed 2026-12-29: a layer step rebuilds only the part of the mesh that changed, 43 to 26 ms at 87,808 blocks, with 0 differing pixels across 38 shots** · Severity medium · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/nbt/StructureView.tsx`
- Claim: Moving a clip slider, isolating or hiding a block rebuilds all geometry, materials and typed arrays for the structure on the renderer thread.
- Evidence: The effect keyed on clipKey, isolate and hiddenKey disposes the group and calls buildMeshes, which walks scene.blocks twice, pushes every vertex into plain number arrays and copies them into Float32BufferAttributes. A slider drag or wheel step fires it once per integer. Cost grows with blocks times quads; not measured.
- Rule: expected practice: an interactive control must stay responsive on a 4-core machine with integrated graphics.
- Proposed change: Build the meshes once per scene and clip with three.js clipping planes, or split the geometry into per-layer chunks and toggle their visibility; at least coalesce rebuilds to one per animation frame.

### A4-035: Translucent quads are fully re-sorted on every camera frame

**Status: fixed 2026-12-26; 23.8 to 2.5 ms per frame at 94,000 quads in a scratch timing** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/nbt/StructureView.tsx`
- Claim: While the camera orbits or pans, every translucent quad is distance-sorted with a comparator, its indices rewritten and the index buffer re-uploaded on each change event.
- Evidence: render() is the OrbitControls change listener and calls sortBackToFront, which skips only when the eye is unchanged. A water-filled structure has tens of thousands of translucent quads; frame cost was not measured.
- Rule: expected practice: per-frame work in a 3D view is bounded on integrated graphics.
- Proposed change: Re-sort only when the eye has moved past an angle or distance threshold, or after movement stops, or use a bucketed sort.

### A4-036: Panning the quest board re-renders every node on each mouse move

**Status: fixed 2026-12-26; not measured** · Severity medium · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/quests/QuestBoard.tsx`
- Claim: Pan, zoom and drag update Board state, so React reconciles every image, line, link and quest node of the chapter per pointer event.
- Evidence: No node or line component is memoised; the view transform is one attribute on the outer g but the whole element tree below it is rebuilt. While dragging a select-all, offsetFor runs drag.ids.includes for every node, which is nodes times selection. the recorded performance pass records a quest chapter of 2,000+ elements in the test instances; frame time on the board was not measured.
- Rule: expected practice: canvas-style panning changes only the transform.
- Proposed change: Memoise the node layer on chapter, selection and live state (excluding view), and hold drag ids in a Set.

### A4-037: Resource line icon fallback can reload forever

**Status: fixed 2026-12-26** · also lens 9 · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/quests/QuestText.tsx`
- Claim: If the bucket fallback icon is also missing, the error handler assigns the same URL again on every failure and keeps requesting it from the main process.
- Evidence: The talia://icon handler answers 404 when no icon is stored (main/services/taliaProtocol.ts), for example before the first icon render. onError sets src unconditionally; assigning src restarts the image load even when unchanged. ItemIcon in RewardForm.tsx records the failed id instead. Not checked in a running app.
- Rule: expected practice: an image fallback is applied once
- Proposed change: Remember that the fallback was tried (state, or compare the current src) and show a text placeholder after that, or reuse ItemIcon.

### A4-038: Typing a commit summary re-renders every changed file row

**Status: fixed 2026-12-26; the file list is still not windowed** · Severity medium · Effort small · Risk medium

- Where: `app/src/renderer/src/views/release/ReleaseSidebar.tsx`
- Claim: The commit title state lives in GitSection next to an unvirtualised, unmemoised list of all changed files, so each keystroke rebuilds the sets, the arrays and every row.
- Evidence: GitSection computes files, spaceFiles, hiddenFiles, chosen, order and byPath on each render and maps all of them through row(); FileRow is not memoised and receives new callbacks. The only cap in the component is OPEN_LIMIT for opening tabs. A pack repository can hold thousands of changed files (line-ending rewrites are listed separately here). Not measured.
- Rule: expected practice: a long list is windowed or memoised and fast-changing input state is kept in its own component
- Proposed change: Move the commit box into its own component holding the title, and window the file list or memoise FileRow with stable callbacks.

### A4-039: Content Sync choices are lost and the pack rescanned on every tab switch

**Status: fixed 2026-12-26** · also lens 9 · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/sync/SyncViews.tsx`
- Claim: Leaving the Content Sync plan tab and coming back discards every per-entry choice and the removal confirmation, and runs the whole plan again.
- Evidence: answers, confirmRemovals and result are component state and load() runs on mount; EditorArea mounts only the active tab. The view shows its own scan time (plan.ms) and lists up to 300 rows per section that each need a choice.
- Rule: expected practice: a review screen with user choices survives a tab switch.
- Proposed change: Keep the plan, answers and result in a store (or useKept) keyed by workspace, and reload only on Check again, apply or a relevant file change.

### A4-040: Every mouse move over the worldgen map re-renders up to 6000 SVG markers

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/worldgen/WorldgenViews.tsx`
- Claim: Hovering the map sets state on each mousemove event, re-rendering the whole 1000-line view including the unmemoised placement overlay.
- Evidence: onMouseMove calls probeAt, which calls setHover synchronously (only the probe IPC is delayed by 120 ms). PlacementOverlay in WorldgenPlacements.tsx is not memoised, receives a new screen object each render and rebuilds one circle per point; services/worldgenLibrary.ts caps points at PLACE_POINTS = 6000. Not measured.
- Rule: expected practice: pointer-move handlers on a low-end machine update only the part that changes, at most once per frame.
- Proposed change: Move the hover readout into its own component with its own state and wrap PlacementOverlay in memo with a stable screen transform.

### A4-041: Every ready index status event throws away the worldgen catalog and form

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/worldgen/worldgenCatalog.ts`
- Claim: Each index.status event with state ready empties the worldgen catalog and reloads it, which blanks the sidebar and unmounts the New worldgen file form with what was typed in it.
- Evidence: The subscriber does not compare with the previous status. services/packIntel.ts emits a ready status from #setReady (after builds, live icon imports and live registry imports) and from noteChanges when pack files change (state stays ready, stale true). refreshWorldgenCatalog() sets the store to null; WorldgenSidebar renders NewWorldgenFile only while the catalog is loaded, so its id, kind and source state are lost. Other modules depend on the state string only.
- Rule: expected practice: derived data is reloaded when its inputs change, not on every status event.
- Proposed change: Refresh only when builtAt or the workspace root changes, and keep showing the old catalog while the new one loads.

### A4-074: Some actions were slower than the last baseline

**Status: fixed 2026-12-29 for the reward tables: the list opens without waiting for the index (5 ms to first rows in the built-copy check) and Delete is held until the index is built. The index build time was measured on 2026-12-29 against the code of 2026-10-09 on the same pack and machine: ready at 36.1 s now and 40.2 s then, so the build to ready did not get slower in code. The audits after ready did: the jar audit takes 25.4 s where the old code takes 4.0 s, since the tag audit began reading every class in every mod jar on 2026-10-27, and the pack audit reads all of config. The cost of those two audits is kept on purpose (Q232): they run in the background and the class scan is what counts tags only code reads. The jar read for the audit now runs alongside tag collection instead of after it (2026-12-29): the audits on a fresh build of the largest test pack finish at 40 s instead of 46 s, with the same finding counts, and tag collection takes about 0.8 s longer** · Severity medium

- Where: `perf/`
- Claim: Audits, reward table calls and pack open were slower than the 2026-10-09 baseline before the fix session.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Re-measure both commits on one machine.

## Low severity

### A4-032: Every closed item picker still filters the whole item list

**Status: fixed 2026-12-27; not measured** · also lens 5 · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/generators/IdPicker.tsx`
- Claim: Each item IdPicker copies and scans the entire item list on mount and whenever the item rows change, although its menu is closed, then scans it again for the display name.
- Evidence: IdPicker.tsx useRows: the local useMemo runs for kind 'item' regardless of the open flag; with an empty query every row passes, rankRows copies the array and slices 60; IdPicker also does items.find for the name. Forms in the command, loot, trade and generator editors hold many pickers. Input size: 48,350 items on the large perf instance (the recorded performance pass).
- Rule: expected practice: work for a closed menu is skipped
- Proposed change: Return early from the memo when not open, and share one id-to-name Map (as chips.useItemNames builds) held once per item list.
- Speed-up argued from complexity, not measured.

### A4-042: Icon writes queue without bound while the game keeps drawing batches

**Status: fixed 2026-12-27; not measured, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/IconCapture.java`
- Claim: Every harvested icon is queued to two writer threads with no backpressure, so on a slow disk the pending pixel arrays accumulate in the game heap.
- Evidence: write() adds a CompletableFuture holding a 64x64 int array (16 KB) per icon to an unbounded fixed pool of 2 threads using Png level 9; advance() lays out the next batch on the next tick regardless. 20,000 queued icons would hold about 330 MB (computed, not measured).
- Rule: expected practice: producers are throttled to consumers on an 8 GB machine
- Proposed change: Hold the next batch while more than a few hundred writes are pending.

### A4-043: jei.read samples every second pixel of each recipe on the client thread

**Status: closed 2026-12-28: the only remainder would change what the tool reports** · Severity low · Effort medium · Risk medium

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/JeiOps.java`
- Claim: With tooltips on (the default) reading the recipe view asks every tooltip source at every 2x2 pixel cell of every visible recipe in one client-thread task.
- Evidence: hover() loops the recipe rectangle in steps of 2 calling getSlotUnderMouse, category.getTooltip, each decorator and each widget, then serialises the lines twice for the map key; a 170 x 120 recipe is about 5,100 samples. Frame time not measured.
- Rule: expected practice: a diagnostic read does not freeze the game window
- Proposed change: Sample slot and widget rectangles directly and grid-sample only the rest at a coarser step, or default tooltips to off.

### A4-044: Screenshots are PNG encoded, decoded and re-encoded on the render thread

**Status: fixed 2026-12-27; not measured, not run in a game** · Severity low · Effort medium · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/LiveShots.java`
- Claim: Each screenshot writes a full PNG on the render thread, then for a crop or max width reads it back from disk and writes it again there.
- Evidence: LiveShots.frame runs from RenderFrameEvent: image.writeToFile then ImageCrop.apply, which does ImageIO.read, optional scale and ImageIO.write on the same file. LiveOps.screenshot allows frames up to 200. Cost not measured; possible speed-up, not measured.
- Rule: expected practice: file IO and image encoding stay off the render thread
- Proposed change: Copy the pixels on the render thread and do crop, scale and one PNG write on a worker thread before completing the future.

### A4-045: Recipe conflict export slices by item count, not by time

**Status: fixed 2026-12-27; not measured, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/ConflictExport.java`
- Claim: Each server task does a fixed number of recipes or pairs, so the tick length grows with pack size and recipe cost.
- Evidence: ConflictExport uses RECIPES_PER_TASK = 2000, REPRESENTATIVES_PER_TASK = 400 and PAIRS_PER_TASK = 300; one pair can call getRecipeFor and up to MAX_LOOKUPS = 40 more in madeWith. LayoutExport (20 ms) and WorldgenOps (45 ms) use time budgets. Not timed; possible stall, not measured.
- Rule: expected practice: work on the game thread is sliced by a time budget
- Proposed change: Stop each task at a nanoTime deadline and resume from the last index.

### A4-046: Entity export ticks every made entity in each client tick

**Status: fixed 2026-12-27; not measured, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/EntityCapture.java`
- Claim: During the settle phase one client tick ticks every entity and every variant state, 100 times over, so large packs will stutter badly or freeze during export.
- Evidence: made holds one entity per type plus up to EntityStates.MAX_STATES = 256 extra per type; tick() runs made.forEach(live) for SETTLE_TICKS = 100, while creation and recording are capped at PER_TICK = 16. Not timed; possible stall, not measured. The 1.21.1 EntityCapture has the same structure.
- Rule: expected practice: per-tick work is bounded on a 4-core CPU
- Proposed change: Settle entities in batches (tick a fixed number or a time budget per client tick and count settle ticks per batch).

### A4-047: A large block search can freeze the game for one long server tick

**Status: fixed 2026-12-26 with A4-005; not run in a game** · Severity low · Effort medium · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveQueries.java`
- Claim: blocks.find scans every loaded section in the radius in a single server task with no time budget.
- Evidence: MAX_RADIUS is 256, so up to 33 x 33 = 1,089 chunks; each section that may hold the block is read position by position (4,096 reads), with a Map.merge per match. WorldgenOps in the same mod slices its work into a 45 ms budget per tick. Not measured.
- Rule: expected practice: long work on the game thread is split into time slices
- Proposed change: Run the chunk loop across ticks with a time budget, as WorldgenOps.tick does, or copy section data and scan off the server thread.

### A4-048: Chroma key allocates several arrays per pixel

**Status: fixed 2026-12-28: chroma key runs in a worker** · also lens 5 · Severity low · Effort small · Risk low

- Where: `app/src/main/core/imagery/imageOps.ts`
- Claim: chromaKey creates an RGB array, a chroma tuple and, with despill, a filtered array for every pixel, on the main thread.
- Evidence: The loop body builds px, calls chroma() which returns a new array, and runs px.filter plus Math.max spread; services/questImagery.ts calls it directly. A 2560x1440 screenshot is 3.7 million pixels. Possible speed-up, not measured.
- Rule: expected practice: no allocation in per-pixel loops
- Proposed change: Use scalar locals for r, g, b, cb, cr and the two non-dominant channels, and run it in a worker.
- Possible speed-up, not measured.

### A4-049: Instance discovery is synchronous on the main thread

**Status: fixed 2026-12-26 for Welcome, crash.newest and setup.scan; Issues, the mod library and the MCP pack picker still discover on main** · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/instances/discoverInstances.ts`
- Claim: Listing instances and the setup scan read launcher registries and per-instance JSON with synchronous calls in the main process.
- Evidence: discoverInstances, detectInstance and scanSetup use readFileSync, readdirSync and statSync; main/index.ts findInstances and ipc/handlers/app.ts setup.scan call them directly. detectInstance parses minecraftinstance.json twice per CurseForge instance (2.9 MB in one test instance), and scanSetup reads the launcher registry up to three times. Not timed.
- Rule: expected practice: file scans stay off the Electron main thread
- Proposed change: Move discovery into a worker task and parse each instance file once.

### A4-050: Library asset search does full scans on the main thread

**Status: fixed 2026-12-28: the library has a search index; a specific name went from about 330 ms to under 10 ms on 393,000 assets, broad terms are unchanged, and the database doubles in size** · also lens 5 · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/library/libraryDb.ts`
- Claim: An asset search scans the assets table in the main process to count, to page and for per-mod counts; the full scans are certain for text-only count and group queries.
- Evidence: searchAssets and countAssetsByMod share assetClause with leading-wildcard LIKE on lower(path); services/modLibrary.ts calls both synchronously. Possible speed-up, not measured.
- Rule: expected practice: interactive search uses an index or runs off the main thread
- Proposed change: Use an FTS5 trigram index on path and return total and per-mod counts from one grouped query in a worker.
- Possible speed-up, not measured.

### A4-051: AI commit title reads each untracked file whole to show 40 lines

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/release/aiCommit.ts`
- Claim: diffOf synchronously loads the full content of untracked files, however large, until its 48,000-character budget is used, on the main process.
- Evidence: Only the first 8,000 bytes are tested for binary and 40 lines kept, but the read is unbounded; a large untracked archive is read entirely.
- Rule: expected practice: bounded reads for previews, especially on a hard disk.
- Proposed change: Read a fixed head (for example 16 KB) through a file handle.

### A4-052: Each quest icon or title render reopens every jar of the pack

**Status: fixed 2026-12-28: a second icon render on a 342-jar pack went from 343 ms to about 9 ms** · also lens 5 · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/render/renderIcons.ts`
- Claim: The imagery.block and imagery.text jobs open a whole AssetStack, render one image and close it.
- Evidence: paintItemIcon calls openPainter(layout) then close(); workers/tasks.ts 'imagery.text' does the same to load the game font; services/questImagery.ts passes the full pack layout. AssetStack.open reads the central directory of every mod jar and lists every assets entry, so one image costs O(jars): 533 mods on the large instance in the recorded performance pass. Possible speed-up, not measured.
- Rule: expected practice: an expensive index is kept while its inputs are unchanged, as StructureScenes already does
- Proposed change: Cache the stack per layout in the worker, dropping it when a jar changes, or give imagery its own long-lived worker.
- Speed-up argued from complexity, not measured.

### A4-053: Surface block colours are decoded one by one on the main process

**Status: fixed 2026-12-28: 23,165 block ids went from 5.4 s to 3.3 s** · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/worldgen/blockColours.ts`
- Claim: The terrain preview resolves and decodes one block texture after another with synchronous PNG decoding on the main process, which for a generated run covers every block id found in its region files.
- Evidence: services/worldgenLibrary.ts #surfaceLooks calls surfaceLooks() directly, not through the worker pool; #savedLooks passes the result of the worldgen.savedBlocks job (all palette ids). The loop awaits each block in turn and calls decodePng and averageFrame inline. The function logs its duration; no recorded number was found in the recorded performance pass.
- Rule: the recorded performance pass preamble: synchronous work on the main process freezes the whole window
- Proposed change: Move the decode and average step into a worker job, or yield between blocks and cache the average per texture key.

### A4-054: CLI and Python detection spawn processes synchronously on the main process

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/main/mcp/clis.ts`
- Claim: findPython and findCli use execFileSync with timeouts of up to 10 s per candidate, from the AI status and preview calls.
- Evidence: clis.ts onPath (5 s timeout) and findPython (10 s per candidate); services/aiIntegration.ts status() and preview() call them on the main process, cached after the first time. questSignoff.ts gitAuthor spawns git the same way on each signed-off quest write. Durations not measured.
- Rule: expected practice: no synchronous child processes on the Electron main process (the recorded performance pass says synchronous work there freezes the window).
- Proposed change: Use execFile with promises and cache the results.

### A4-055: Report previews read whole files to return the first few kilobytes

**Status: fixed 2026-12-27; a 50 MB report preview went from 26 to 0.5 ms** · Severity low · Effort small · Risk low

- Where: `app/src/main/mcp/liveAssistant.ts`
- Claim: readCapped loads the entire report before cutting it to maxBytes, for every changed file after a run.
- Evidence: liveAssistant.ts readCapped: readFileSync then subarray(0, maxBytes); previews calls it for each changed text file with a share of maxBytes, synchronously on the main process. Report sizes were not measured.
- Rule: expected practice: read only the bytes returned.
- Proposed change: Open the file and readSync at most maxBytes, as liveKubejs.ts readFrom already does.

### A4-056: Echo stage lookup rereads every server script synchronously on each preview

**Status: fixed 2026-12-27; a repeat stage lookup over 300 scripts went from 169 to 33 ms** · also lens 7 · Severity low · Effort small · Risk low

- Where: `app/src/main/services/echoes.ts`
- Claim: stageSources reads up to the script limit of KubeJS server scripts with readFileSync on the main process for every echo lint and every stage source request, with no cache.
- Evidence: services/echoes.ts scriptFiles walks kubejs/server_scripts up to SCRIPT_LIMIT and stageSources reads and splits each file. Callers: generators.ts #echoLint (every echo preview) and the echoes.stageSources handler. The cost grows with scripts times stages; no measurement was taken.
- Rule: expected practice: no repeated synchronous pack scan on the main process during typing, on a hard-disk machine
- Proposed change: Cache script text by path and mtime, or keep a stage-to-script index invalidated through noteChanges.

### A4-057: Waiting for a lease lock blocks the main process for up to 3 seconds

**Status: closed 2026-12-28: the lock is held only for a read and an atomic write, and a dead owner is cleared at once** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/gameLease.ts`
- Claim: A contended or recently orphaned lease.lock makes #update sleep synchronously in 20 ms steps until LOCK_WAIT_MS passes, then throw.
- Evidence: gameLease.ts #lock loops with pauseSync(20) up to 3000 ms; a lock left by a crashed process is only treated as stale after 10 000 ms, so calls in that window block the full 3 s. index.ts calls gameLeases.modeOf, choose and intend in the main process.
- Rule: expected practice: no synchronous sleeps on the Electron main thread
- Proposed change: Make the lock wait asynchronous (a promise-based retry), or record the owner pid in the lock and clear it at once when that process is gone.

### A4-058: Every quest edit preview reads and hashes the whole book before its cache check

**Status: fixed 2026-12-28: quest texts are reused while the files are unchanged, 63 ms to under 1 ms on a warm read** · also lens 5 · Severity low · Effort small · Risk low

- Where: `app/src/main/services/questEdits.ts`
- Claim: view() and inspect() read all quest sources from disk and SHA-1 them on the main process even when the cached result is then returned.
- Evidence: #run() calls #context(), which runs readQuestSources(root) synchronously, then hashes every source text to build the cache key; inspect() goes through the same path for one object. Cost grows with the number of quest files; not measured.
- Rule: expected practice: invalidate a source cache from the file watcher instead of re-reading to find out nothing changed.
- Proposed change: Keep the sources in memory and drop them on noteChanges for the quest folder; keep the fresh read for apply().
- Speed-up argued from complexity, not measured.

### A4-059: Surface look data piles up with every drafted biome edit

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/worldgenLibrary.ts`
- Claim: While a biome draft exists, each new revision adds another set of surface looks that is kept until the pack is rescanned.
- Evidence: worldgenLibrary.ts #surfaceLooks stores promises in #looks under a key that includes view.revision when any biome is drafted. #looks is cleared only in #load (new index build) and reset(); draft, fileDraft and #changed clear #prepared but not #looks.
- Rule: expected practice: a cache keyed by edit revision drops old revisions, or memory grows through an editing session on an 8 GB machine
- Proposed change: Keep only the current revision, or clear #looks wherever #prepared is cleared for a biome edit.

### A4-060: Listing terminal profiles runs blocking processes on the main thread

**Status: fixed 2026-12-27; the main thread was blocked for 210 ms, now 14 ms** · Severity low · Effort small · Risk low

- Where: `app/src/main/terminal/terminalHost.ts`
- Claim: The first terminal.profiles or terminal.create call runs where.exe twice and reg.exe once with execFileSync, each with a 3 s timeout, on the main process.
- Evidence: terminalHost.ts shellProfiles() calls onPath for pwsh.exe and git.exe, and terminal/wsl.ts wslDistros() runs reg.exe query, all synchronous. The result is cached, so it happens once per window; worst case is 9 s of blocked window if the calls time out. Not measured.
- Rule: expected practice: no synchronous child processes on the Electron main thread (gameGuard.ts already moves process listing to a worker for this reason)
- Proposed change: Make shellProfiles async with execFile and cache the promise, or probe it once after the window shows.

### A4-061: Idle entity animation re-renders React on every frame

**Status: fixed 2026-12-27; not measured** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/EntityViewer.tsx`
- Claim: A rigged entity with an idle animation starts playing on open and sets React state on every animation frame to move the model.
- Evidence: RigScene initialises playing to rig.idle !== null; its requestAnimationFrame loop calls setTime each frame, so the component with its full animation &lt;select&gt; reconciles each frame before the effect calls pose() and render().
- Rule: expected practice: per-frame 3D updates go straight to the scene, with the UI readout refreshed far less often, to spare a 4-core machine with integrated graphics
- Proposed change: Pose and render from the frame callback through poser.current and update the slider and time label a few times a second.

### A4-062: Loot editor recomputes every row on each keystroke

**Status: closed 2026-12-29: measured in the built app on the largest loot table of the largest test pack (102 rows) and no fix is needed. A keystroke takes 4 ms (worst 10) in the filter box and 5 ms (worst 7) in a weight field; with the CPU slowed four times, 15 ms (worst 38) and 24 ms (worst 28). No keystroke caused a long task. Clearing the filter at the slowed speed takes 117 ms, which is the rows mounting again, not the recomputing the finding names** · Severity low · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/analysis/LootView.tsx`
- Claim: LootView builds all row, set and pool markup inside one unmemoised render, so typing in the filter or an editor field recomputes dropped entries, sets and sorting for every row.
- Evidence: LootView.tsx is one component; editor, query and weight state live in it; droppedOf rebuilds two Maps per call and is called from changed, itemRow and setGroup; groupRows appends with [...(bySet.get(s) ?? []), r], quadratic in set size. No timing was taken.
- Rule: expected practice: per-row derived data is computed once per view result
- Proposed change: Memoise per-row facts on the view and ops, and move item rows into a memoised row component.

### A4-063: Class source editor is destroyed and rebuilt on any settings change

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/library/LibraryClassView.tsx`
- Claim: JavaText lists the whole settings object as an effect dependency, so any saved setting disposes the Monaco editor and model and loses the scroll position.
- Evidence: PresetView and SnbtPane create the editor once and apply settings with updateOptions.
- Rule: expected practice: editor options are updated in place.
- Proposed change: Create the editor on [text] and apply font settings with updateOptions in a second effect.

### A4-064: Animated quest theme preview repaints the whole book 30 times a second

**Status: fixed 2026-12-29: the preview paints in layers and repaints only the moving area, with 0 differing pixels across 18 shots; the time was not measured** · Severity low · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/quests/theme/BookPreview.tsx`
- Claim: While a theme has moving dependency lines or an animated texture, every frame repaints the whole book, including up to six pattern fills per line.
- Evidence: draw() calls paintScene for the full canvas each FRAME_MS (33 ms); bookScene.lines creates a CanvasPattern and a DOMMatrix for each of 1 to 6 segments of each line, and Brush.text re-measures and truncates every label. brush.moving is set whenever the line speed is above 0 or a sheet has several frames. Not measured.
- Rule: expected practice: static layers are drawn once to an offscreen canvas and only animated parts are redrawn, on integrated graphics in particular
- Proposed change: Cache the static layers in an offscreen canvas keyed by scene and size, and redraw only lines and animated sprites per frame.

### A4-065: Panning the skill board re-renders every node and line on each pointer move

**Status: fixed 2026-12-27; not measured** · Severity low · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/skills/SkillBoard.tsx`
- Claim: Pan and zoom are React state at the top of SkillBoard, and neither Node nor Lines is memoised, so a large tree is rebuilt on every pointer event.
- Evidence: onMove calls setView for each pointermove; the render maps all model.skills to Node (each with IconView and TextureImage) and all edges to SVG lines, although only the transform of .sk-world changes. Not measured.
- Rule: expected practice: a canvas pan changes one transform and does not re-render the items
- Proposed change: Memoise Node and Lines with stable handlers, or apply the pan transform through a ref and commit the state on pointer up.

### A4-066: Typing in one shop offer re-renders every offer card

**Status: fixed 2026-12-27; not measured** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/trading/OfferList.tsx`
- Claim: No offer card or row is memoised and the callbacks are new on each render, so one keystroke re-renders all cards of a shop.
- Evidence: OfferList maps every offer to OfferCard and ShipmentRow with inline handlers; ShopView also recomputes offerChecks over all offers and compares them with the saved list on each edit. The shop spec sizes a shop at 200 offers. Not measured.
- Rule: expected practice: list editors memoise rows so a keystroke costs one row on a 4-core machine.
- Proposed change: Memoise OfferCard, make change/duplicate/remove stable with functional updates, and keep the per-offer findings array stable.

### A4-067: 3D worldgen hover raycasts every triangle on every mouse move

**Status: fixed 2026-12-27; not measured** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/worldgen/WorldgenMesh.tsx`
- Claim: The 3D view tests the pointer ray against all triangles of the terrain or voxel mesh for each mousemove event, on the UI thread.
- Evidence: onMouseMove builds a Raycaster and calls intersectObjects with no spatial index and no per-frame throttle. The terrain grid follows the pane at one vertex per 4 pixels (WorldgenViews.tsx, width and height up to 1024), so a 1400x900 pane gives about 350x225 vertices and 156,000 triangles. Not measured.
- Rule: expected practice: per-pointer-move work on integrated graphics and a 4-core CPU is bounded and frame-throttled.
- Proposed change: Throttle to one raycast per animation frame; for the surface mesh march the ray over the height array instead of testing every triangle.

### A4-068: 3D worldgen view leaves its WebGL context to the garbage collector

**Status: fixed 2026-12-27 for the worldgen view** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/worldgen/WorldgenMesh.tsx`
- Claim: Each time the 3D view is remounted it creates a new WebGL context and never forces the old one to be released.
- Evidence: The cleanup calls renderer.dispose() but not forceContextLoss(); a search for forceContextLoss across app/src finds nothing. The view is remounted on every tab switch and every Surface/Blocks toggle (setShown(null) in WorldgenViews.tsx), and Chromium drops the oldest context past its limit.
- Rule: expected practice: a short-lived three.js renderer releases its context on unmount.
- Proposed change: Call renderer.forceContextLoss() after dispose(), here and in any other viewer that creates a renderer per mount.

### A4-069: Changing 3D relief rebuilds the whole mesh instead of scaling it

**Status: fixed 2026-12-27; not measured** · also lens 5 · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/worldgen/WorldgenMesh.tsx`
- Claim: A new relief factor re-decodes the runs and rebuilds every vertex although only the Y scale differs.
- Evidence: relief is in the effect dependency list; buildVoxels and buildTerrain multiply only Y by it (and buildTerrain re-decodes the PNG through pixels()). Setting object.scale.y is constant work instead of work proportional to the cells of the grid (up to VOXEL_GRID = 128x128 columns times layers).
- Rule: expected practice: a display-only transform does not rebuild geometry.
- Proposed change: Build with relief 1 and apply relief as object.scale.y, adjusting locate() and centreY to match.
- Speed-up argued from complexity, not measured.

### A4-070: One worldgen tab redrawing cancels the render of another one

**Status: fixed 2026-12-27** · also lens 9 · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/worldgen/WorldgenViews.tsx`
- Claim: worldgen.cancel stops all preview renders, so with two dimensions open side by side a redraw in one drops the other view's render in flight, which is not requested again.
- Evidence: The render effect cleanup calls worldgen.cancel with no id; services/worldgenLibrary.ts cancel() bumps one shared epoch and prunes the pool. A superseded render resolves to null, which the caller ignores, leaving the old image until one of its own inputs changes. Read from the code; two-group case not run.
- Rule: expected practice: cancellation names the request or view it cancels.
- Proposed change: Pass a view id with worldgen.render and worldgen.cancel and keep one epoch per view.

### A4-071: The first shop block recipe lookup is slow

**Status: closed 2026-12-29: no longer true; the data is built at pack open, and only a call made before that finishes waits for it (6.4 s early, 50 ms once settled)** · Severity low

- Where: `perf/f36-check.mjs`
- Claim: The first Shop block recipe lookup after a pack opens takes 7 to 10 s.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Time it with f36-check, then warm the lookup after indexing.

### A4-072: The recipes of a type page mounts up to 500 cards at once

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/renderer/src/views/analysis/RecipesView.tsx`
- Claim: The page that lists the recipes of one type built up to 500 cards at once.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Page it with `pageOf` as the lookup does.

### A4-073: Quest delete and add inspect one object at a time

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/main/mcp/questWrites.ts`
- Claim: The MCP quest delete and add tools read each object on its own instead of using the shared reader.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Use one `questEdits.reader(ops)` per call.

### A4-075: The pack checks after indexing stalled the window for over a second

**Status: fixed 2026-12-29; the longest block is 130 ms (worst 149) over three runs, the audit output has the same hash before and after, and the audits take 17.8 s instead of 19.0 s. Left: about 120 to 130 ms when the audit inputs arrive from the workers, and the loot audit, which is not sliced and reached 149 ms once** · Severity medium

- Where: `app/src/main/core/audit/recipeGraph.ts`, `app/src/main/core/audit/packAudits.ts`
- Claim: The recipe cycle check held the main process for about 1.7 s in one stretch on a large pack, and the tag audit for 220 to 340 ms.
- Evidence: Measured on 2026-12-29 in the built app on the largest test pack, three runs: the longest block had a median of 1,716 ms. The cycle check rescanned every conversion for every component without yielding. Found during the fix session, not by the audit.
- Proposed change: Assign each conversion to its ring once, and run the cycle check, the tag audit and the removed-recipe loop in slices.
