---
title: "Lens 9: Standards"
description: "Audit findings on anything else against the yardstick."
sidebar:
  label: "9. Standards"
  order: 10
---

Anything else against the yardstick. This page lists 132 findings, 3 of them added during the fix session. Every finding from the audit itself was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## High severity

### A9-001: Raw-material tree overcounts shapeless recipes with repeated ingredients

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/src/main/core/audit/recipeGraph.ts`
- Claim: tree() visits every input slot separately and rounds crafts up per slot, so repeated shapeless ingredients are listed once per slot and their raw totals are multiplied.
- Evidence: recipeFlow.ts slotsOf gives a plural 'ingredients' array one slot per entry (test/recipeGraph.test.ts 'reads shaped counts per cell and shapeless ingredients per slot'). RecipeGraph uses mergedSlots() for pairs, conversions and yields, but TreeBuilder.filled() reads node.slots unmerged and visit() does Math.ceil(need / usable.count) per child. Read from code: 4 separate slots of one plank, with planks made 4 per log, give 4 logs instead of 1. Reached through the recipes_tree MCP tool (packAnalysis.recipesTree).
- Rule: expected practice: a material total a tool reports must match what the recipes need
- Proposed change: Merge identical slots (mergedSlots) in TreeBuilder.filled before visiting, and add a test with a shapeless recipe whose repeated ingredient has a multi-output recipe.

### A9-006: Text saves write straight over the pack file, not through a temp file

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk medium

- Where: `app/src/main/services/files.ts`
- Claim: FileService.write, the save path for editor text files, replace-in-files and new guide pages, truncates and rewrites the target in place, so a crash, power cut or full disk mid-write leaves a half-written or empty file.
- Evidence: files.ts write() calls writeFileSync(file, body) on the target, while writeBytes() in the same class goes through a temp file and rename. write() is called by fileReplace.ts (replaceInFiles) and guideme.ts (createTheme, create, newPage). The history capture taken just before is in memory and is recorded only after the write succeeds, so a failed write leaves no undo step either.
- Rule: the house data and schemas standard, Writes: 'Atomic: write to &lt;name&gt;.tmp, flush, rename over the original'
- Proposed change: Make write() encode the text and go through the same temp-and-rename helper as writeBytes(), keeping symlink and file attribute behaviour (resolve a link before renaming over it); record the step only after the rename.

### A9-007: A syntax error in a shared JSON file makes a generator save replace it

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/src/main/services/generators.ts`
- Claim: When the loot modifier list, the KubeJS lang file or the job-site tag file does not parse, the generator treats it as empty and writes a new file holding only its own entry, dropping every existing one.
- Evidence: generators.ts emit(): on a parse failure the list stays { replace: false, entries: [] }, the new id is appended and the file is added with state 'changed', so write() saves it. #planProfession's readJson returns null on a parse failure and core/generators/professionSchema.ts planProfession uses {} for a lang or tag file that is not a record, then plans { ...{}, [key]: name } and values: [id]. No problem, lint finding or block is raised; only a log warning.
- Rule: the house data and schemas standard, Schemas at every boundary: 'A failed parse logs warn ... and returns a usable error'
- Proposed change: When an existing merge target cannot be parsed, return a problem (or set blocked) naming the file, so write() refuses until the user fixes it. Treat only a missing file as empty.

### A9-008: An unreadable spawner drafts file is overwritten by the next draft save

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/src/main/services/spawnerStudio.ts`
- Claim: If spawner-drafts.json does not parse, saveDraft or deleteDraft replaces it and every saved draft in it is lost.
- Evidence: spawnerStudio.ts drafts() catches every error from readDrafts(), logs a warning and returns []; saveDraft() and deleteDraft() then write that list over the same file with writeFileSync. readDrafts() also turns any non-array JSON into [] with no log. The file is written in place (#writeDrafts), so an interrupted write can produce the unreadable state.
- Rule: the house data and schemas standard, "Writes" (backups for user documents) and "Saved data is versioned"
- Proposed change: When the drafts file cannot be read, refuse the save (or move the file to a .bak name first), write through a temp file and rename, and give the file a version and a schema.

### A9-009: Unreadable worldgen drafts are replaced by an empty set on the next edit

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/src/main/services/worldgenLibrary.ts`
- Claim: A worldgen-drafts.json that fails to parse is treated as empty and overwritten by the next edit, losing all unsaved worldgen work; a failed draft save is only logged.
- Evidence: worldgenLibrary.ts #draftMap() catches the parse error, keeps an empty map and caches it; #saveDrafts() then writes that map over the file with writeFileSync (not atomic). The file is written with version: 1 but #draftMap() never reads the version and casts the parsed JSON without a schema. #saveDrafts() catches write errors and only calls log.error, so the user is not told the edits are not kept.
- Rule: the house data and schemas standard, "Saved data is versioned" (a newer file is opened read-only, never rewritten) and "Writes"
- Proposed change: Parse with a schema and check the version; on failure rename the file aside before any write and report it to the user; write atomically and surface a failed save.

### A9-010: Beta and public builds hide Quests, Trading, GuideMe and five more views

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/src/renderer/src/activity.ts`
- Claim: The case list from 'chapters' to 'sync' falls through to one return gated on the Content Sync channel feature, so every one of those views is invisible in any channel that does not ship Content Sync.
- Evidence: activity.ts lines 59-69: chapters, skills, trading, builders, spawners, generators, commands, keybinds, guides and sync share `return featureShipped('contentSync') && ...`. app/src/shared/channelFeatures.ts lists contentSync for 'dev' and 'internal' only; the build targets file sets channel 'beta' and 'public' for those targets. git log -S shows commit 2862ed3 'Gated Content Sync to the dev and internal channels' added that line above the next case, capturing the whole list. The activity bar, the view.* commands (when: viewVisible) and Sidebar (falls back to Explorer) all use viewVisible. app/test has no viewVisible test.
- Rule: expected practice: a channel gate covers only the feature it names; a public build must contain the modules the spec lists
- Proposed change: Give 'sync' its own case with featureShipped('contentSync') and return profile !== null for the other views; add a unit test of viewVisible per channel.

### A9-011: Restoring kept files deletes the copies that failed to restore

**Status: fixed 2026-12-26; the notice was not seen in the running app** · Severity high · Effort small · Risk low

- Where: `app/src/renderer/src/recovery.ts`
- Claim: restore() settles the whole held file after the loop even when some documents could not be opened, destroying the only copy of those edits.
- Evidence: recovery.ts restore(): a document with no model after openDocument is logged and skipped with `continue` (openDocument does not throw; a deleted or unreadable file ends with status missing/error and no model), then `await settle(root)` runs unconditionally; main/services/recovery.ts settle() does rmSync of &lt;key&gt;.held.json with all documents. The user is then told 'N kept files could not be restored'.
- Rule: the house error handling standard, 'Preserving unsaved work': delete each file once it is restored or discarded
- Proposed change: Settle per document: keep the failed ones in the held file (or write their text to a named file and say where) and clear only what was restored.

### A9-013: Unsaved settings are lost on switching editor tabs

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/src/renderer/src/views/SettingsView.tsx`
- Claim: The Settings draft lives in component state and the editor area mounts only the active tab, so switching to another tab and back, or closing it, silently discards every unsaved setting.
- Evidence: SettingsView.tsx holds draft and linter in useState initialised from the saved store; shell/EditorArea.tsx GroupView renders only VIEW_CONTENT for the active resource. Nothing marks the settings view dirty for closeTab, so there is no prompt. The draft includes multi-line AI prompt templates.
- Rule: the house error handling standard, Preserving unsaved work
- Proposed change: Keep the draft in a module store (as lootStage keeps staged ops), reset it on save, and prompt on close while dirty.

### A9-014: Recipe slots keep tag members from before a tag edit or pack switch

**Status: fixed 2026-12-26; a tag edit shows in recipe slots once the index rebuilds** · Severity high · Effort small · Risk low

- Where: `app/src/renderer/src/views/analysis/RecipeGui.tsx`
- Claim: The module-level tag member caches are filled once and never cleared, so recipe slots and tanks keep showing old members after a tag changes, the index rebuilds or another pack is opened in the window.
- Evidence: RecipeGui.tsx members and fluidMembers: the only delete is in the failure path (search for members.clear/delete across renderer/src found that one line). workbench.ts adoptWorkspace switches packs without reloading the page. Sibling stores reset on change (LootSidebar, StructuresView, ModsView subscribe to workspace/indexStatus). useCandidates and useGridRefs both read these caches.
- Rule: expected practice: a cache of pack-derived data is dropped when the pack or its index changes
- Proposed change: Clear both maps (and the captured and layouts stores) on workspace change and when indexStatus reports a new builtAt.

### A9-015: Unsaved GuideMe preset edits are dropped with no warning

**Status: fixed 2026-12-26** · Severity high · Effort medium · Risk low

- Where: `app/src/renderer/src/views/markdown/presetActions.ts`
- Claim: Closing a preset tab, switching or closing the pack, or closing the window throws away unsaved preset edits without asking.
- Evidence: PresetView.tsx keeps edits only in the presetEdits store. The layout.subscribe callback in presetActions.ts deletes entries whose tab is no longer open. closeTab in workbench.ts asks only when isDirty(uri) (docStatus), confirmDiscard uses dirtyUris() and the beforeunload handler in App.tsx uses hasDirtyDocuments(); none reads presetEdits. EditorArea.tsx uses presetTabEdited only to draw the tab's unsaved dot. Read in code, not run in the app.
- Rule: expected practice: work shown as unsaved is never discarded without a prompt; every other unsaved text document prompts on close.
- Proposed change: Let the close, pack-switch and quit guards count presetEdits (a tab-level dirty hook that closeTab, confirmDiscard and beforeunload all consult), with Save, Don't save and Cancel.

### A9-017: Staged quest, reward table and loot edits are dropped without any warning

**Status: fixed 2026-12-26; staged edits are not in the recovery stash yet** · Severity high · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/quests/questEditStage.ts`
- Claim: Unsaved staged edits are thrown away with no prompt when the user closes the window, opens or closes a pack, or only toggles read-only on the same pack.
- Evidence: questEditStage.ts, rewardStage.ts and views/analysis/lootStage.ts each clear their staged list and undo stack in a workspace.subscribe callback. workbench.ts setReadOnly calls workspace.set(info), which fires all three for the same pack. confirmDiscard in workbench.ts and the beforeunload handler in App.tsx look only at dirty documents (dirtyUris, hasDirtyDocuments). recovery.ts stashes documents only; stagedSync.ts sends the lists to main, where workspace.ts keeps them in memory. Read in code, not run in the app.
- Rule: the house error handling standard, Preserving unsaved work; the house baseline, Crashes leave a report ('Unsaved work is written to recovery/')
- Proposed change: Clear the stages only when workspace.root changes, count staged edits in confirmDiscard and the beforeunload guard, and include them in the recovery stash.

### A9-018: Test fixtures carry names the release gate forbids

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/test/issues.test.ts`
- Claim: Some test fixtures in the published folder use names that the release gate's forbidden patterns match.
- Evidence: Lines 309-322 of the issues test and lines 76-110 of the audit rules test hold such names; the gate scans test files and its allow list does not cover them. The gate was not run.
- Rule: the project conventions, Open source: only app/ is published
- Proposed change: Rename the fixtures to synthetic names, then search the tests for any remaining forbidden pattern.

### A9-158: A trade tag file that can't be read is replaced by a villager book save

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/src/main/core/generators/tradeBook.ts`
- Claim: When the pack's own trade tag file exists but does not parse, or parses to something that is not an object, a villager book save writes a new file at the same path and the old entries can be lost.
- Evidence: The book plan reads each file it merges into and treats a parse failure or a non-object as an empty file. The save is blocked only for a bad target path, never for a broken file. Found during the fix session while fixing A9-007, and confirmed by one read-only check.
- Rule: the house data and schemas standard, Schemas at every boundary: 'A failed parse logs warn ... and returns a usable error'
- Proposed change: Block the save and name the file when an existing trade file cannot be parsed or is not an object. Only a missing file counts as empty.

### A9-159: Unreadable command and generator drafts files are overwritten by the next draft save

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/src/main/services/commandLibrary.ts`
- Claim: If the command drafts or generator drafts file does not parse or is not a list, saving or deleting a draft replaces it and every saved draft in it is lost. The recent commands list has the same shape.
- Evidence: Both services read the drafts file, turn a parse failure or a non-list into an empty list, and write that list back in place. Found during the fix session while fixing A9-008, and confirmed by one read-only check.
- Rule: the house data and schemas standard, Writes (backups for user documents)
- Proposed change: Move an unreadable file aside before the first write, log it, and write through a temp file and a rename. Keep the file formats.

## Medium severity

### A9-003: Saving a quest file silently deletes unknown escapes from its strings

**Status: fixed 2026-12-26; a file with an unknown escape in a key or stray text after the last brace is now refused with a line number** · Severity medium · Effort small · Risk medium

- Where: `app/src/main/core/quests/questDoc.ts`
- Claim: The quest editor's SNBT reader drops both characters of an escape it does not know, so a save rewrites the file without them.
- Evidence: Parsed a file holding title: "a\nb \& c" with parseQuestDoc and reprinted it: the output was "a\nb c", with \& gone. The same reader backs QuestBookDraft, RewardTableDraft and the shops service. The read view (questSnbt.ts) keeps \& for the same input. What the game's own reader does with \& was not checked.
- Rule: expected practice: an editor keeps the text it did not change (and data loss on save is never silent).
- Proposed change: Keep an unknown escape as written (backslash and character) through read and print, or refuse the file with a line number.

### A9-005: A save during a running transaction deletes that transaction's undo blobs

**Status: fixed 2026-12-26 with A4-021; blobs are not collected while a transaction or folder capture is open, covered by a test** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/editHistory.ts`
- Claim: Blobs stored for a transaction that has not committed yet are not in done or undone, so any other commit, undo or redo in the meantime collects and deletes them and the later step cannot be undone.
- Evidence: editHistory.ts: recordFile and captureTree call #store, which writes a blob and lists it in journal.blobs at once; the changes sit in the AsyncLocalStorage Pending until the transaction ends. #commit calls #prune, which ends with #collect; #collect deletes every listed hash that #referenced() (done and undone only) does not contain. An edit made outside the transaction has no store and commits immediately. Transactions span awaits for MCP writes, replace-in-files, content sync and quest edits; files.trash() stores a whole folder with captureTree before it awaits moveToTrash. Found by reading the code, not reproduced.
- Rule: the house data and schemas standard, Writes: 'Writes that matter are undoable within the session'
- Proposed change: Have #referenced() include the hashes of every open Pending (keep a set of them) and of captured-but-not-yet-recorded trees; add a test that commits an unrelated edit in the middle of a transaction and then undoes the transaction.

### A9-012: Unsaved NBT edits are never kept for crash recovery

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk low

- Where: `app/src/renderer/src/recovery.ts`
- Claim: unsavedDocs only collects documents that have a Monaco model, so a dirty NBT file or chunk is skipped and its edits are lost on a crash or crash reload.
- Evidence: recovery.ts unsavedDocs(): `for (const uri of dirtyUris()) { const model = modelOf(uri); if (model) ... }`. NBT documents are registered by a DocHandler in nbt/nbtDocs.ts, keep their tree in the nbtDocs store, and documents.ts openDocument stores them with model: null; patchNbt marks them dirty. main/services/recovery.ts only writes what it is sent. The crash screen in shell/ViewBoundary.tsx offers 'Reload window' after stashNow(), which drops them.
- Rule: the house error handling standard, 'Preserving unsaved work': write every unsaved buffer
- Proposed change: Let DocHandler expose a snapshot/restore pair (NBT: wire text of the tree) and include it in the stash and restore paths.

### A9-019: Companion swallows several failures without logging them

**Status: fixed 2026-12-26; compiled, not run in a game** · Severity medium · Effort small · Risk low

- Where: `app/companion/common/src/main/java/app/talia/companion/common/ExportFolder.java`
- Claim: Failed result and manifest reads or writes, an unreadable mods folder, the parse error of a rejected request and unreadable Curios data disappear silently.
- Evidence: ExportFolder.readManifest, takeRequest, writeResult and jarsIn catch and ignore; ConflictExport.facts returns null on any error; LiveInventory.curiosHandler, curiosTag and loadCurios return null or false, so inventory save can write a snapshot without Curios and report success. A lost result.json leaves TALIA waiting until its poll limit.
- Rule: the house logging standard, What to log: every failure path logs before it returns; every swallowed error at warn
- Proposed change: Log each at warn with the path or id, and report in the inventory save reply when Curios could not be captured.

### A9-021: A failing EU feed is dropped without any log line

**Status: fixed 2026-12-26; compiled, not run in a game** · Severity medium · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/LiveMi.java`
- Claim: When delivering a tick of an EU feed throws, the feed is removed silently, so it vanishes from the feed list with no way to learn why.
- Evidence: LiveMi.tick: catch (RuntimeException e) { return true; } inside removeIf; deliver() can throw from several reflective calls with descriptive messages that are all discarded. Returning true also for a null level or missing storage is unlogged.
- Rule: the house baseline, Logging is part of done: every failure path logs before it returns
- Proposed change: LOGGER.warn with position, dimension, tier and the exception before removing the feed, and report the reason in the next mi.power list.

### A9-022: Direct extract can write to the wrong container slot

**Status: fixed 2026-12-26 on 26.1.2 (1.21.1 was already correct); compiled, not run in a game** · Severity medium · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveBlocks.java`
- Claim: With direct set, extract walks the slot indexes of the capability handler but writes the remainder to the same index of the block container, which is a different slot when the handler is a sided or remapped view.
- Evidence: transferItems: when the handler is not a StacksResourceHandler and the block entity is a Container, slots = DirectSlots.of(container). The extract loop reads stackAt(handler, i) for i &lt; handler.size() and then calls slots.set().accept(remainder, i) on the container. A side view that exposes container slot 2 as handler slot 0 would leave slot 2 untouched and overwrite slot 0 with the remainder of the other stack. The insert path does not have this problem because insertDirect both reads and writes through slots. Not run in a game.
- Rule: expected practice: a write goes to the same slot that was read
- Proposed change: In the direct path loop over slots.size() and read with slots.get(), as insertDirect does, so reads and writes use one index space; apply the same check to the 1.21.1 copy.

### A9-023: Inventory restore clears the inventory and silently drops unreadable stacks

**Status: fixed 2026-12-26 in both versions; compiled, not run in a game** · Severity medium · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveInventory.java`
- Claim: Restoring a snapshot empties the player inventory and ender chest first, then skips any stack that no longer decodes without saying so, and reports restored true with the snapshot stack counts.
- Evidence: fill() calls container.clearContent() and then keeps only successful parses; the error result is never read or logged. restore() answers with describe(), whose stacks and ender_chest_stacks come from the file, not from what was placed. A snapshot taken before a mod was removed or an item changed loses those stacks. curiosTag/loadCurios also return null/false on reflection failure with no log. No copy of the inventory being replaced is taken.
- Rule: the house logging standard, What to log (every swallowed error at warn)
- Proposed change: Count and name the stacks that fail to decode, log them at warn, return them in the answer, and save the current inventory to a previous-inventory snapshot before clearing.

### A9-024: Quest book reload reports success even when the command fails

**Status: fixed 2026-12-26 in both versions; compiled, not run in a game** · Severity medium · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveQuests.java`
- Claim: quests.reload ignores the result of the reload command and returns an empty success answer, so TALIA can tell the user the game picked up their quest edits when it did not.
- Evidence: LiveQuests.handle case quests.reload discards the CommandRun returned by Live.runCommand (which has success and lines) and returns new JsonObject(), with command output suppressed. services/questSync.ts reload() treats any answer without ok:false as reloaded. The same discard is in case quests.open for "ftbquests open_book". Same code in the 1.21.1 tree (LiveQuests 379 of 380 lines identical).
- Rule: the house error handling standard, Handling an error (a failure is logged and turned into a message the user can act on)
- Proposed change: Check CommandRun.success; on failure log it with the command text and return LiveChannel.failure with the command lines.

### A9-027: An unreadable recipe-conflicts.json is overwritten by the next ignore toggle

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/audit/conflictIgnores.ts`
- Claim: When the ignore file does not parse, the caller treats it as empty, and the next ignore or un-ignore writes a file holding only that change.
- Evidence: parseConflictIgnores throws on bad JSON; services/packAnalysis.ts #ignoredConflictTypes catches it and returns an empty set, and setConflictTypeIgnored builds on that set and writes. A hand edit with one stray comma loses every listed type. The file also has no version field.
- Rule: the house data and schemas standard 'Writes' (keep the previous version) and 'Saved data is versioned'
- Proposed change: Return a failure from the parse, refuse the toggle with the parse message while the file is unreadable, and write a version field.

### A9-030: Required Minecraft version ranges are never checked

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/mods/modManifest.ts`
- Claim: The mod list receives the pack's Minecraft version but never compares a mod's required minecraft range with it.
- Evidence: PlatformVersions.minecraft is passed from main/index.ts and read nowhere; platformVersion returns null for everything but neoforge. modManifest.test.ts 'applies version ranges ... including the loader' passes minecraft 1.21.1 against [1.21,1.21.1) and expects no finding, so the omission is pinned by a test; no reason for it is recorded in the files read.
- Rule: expected practice: a dependency report flags every range the loader would refuse to start with.
- Proposed change: Return platform.minecraft for the minecraft id, or record why not and drop the unused field.

### A9-031: One bad chunk entry makes the whole region file unopenable

**Status: fixed 2026-12-27** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/region/regionReader.ts`
- Claim: readRegionSlots throws on the first chunk with a bad offset or length, so no chunk of that file can be browsed, edited or restored.
- Evidence: The function throws inside its 1,024-slot loop. NbtWorkbench.regionOpen, #slot, replaceChunk and restoreChunkSectors call it with no catch around the slot, while regionHealth.ts reports the same faults one chunk at a time, so the app can list a damaged file it cannot open.
- Rule: the house error handling standard, Errors: an expected bad input is reported so the user can act on it.
- Proposed change: Return the good slots plus a list of broken ones; keep writes refused only for the broken chunk or a file with overlaps.

### A9-032: Headless CLI timeout does nothing for .cmd and .bat commands

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk medium

- Where: `app/src/main/core/release/aiCommit.ts`
- Claim: When the CLI is a .cmd or .bat it runs under a shell, the timeout kills only cmd.exe, and the call resolves when the real process ends by itself.
- Evidence: Called runHeadless on a .cmd that starts node for 8 s with timeoutMs 1000: it resolved after 8,104 ms with code null. npm installs of the supported CLIs are .cmd shims; a hung one is never stopped.
- Rule: expected practice: a timeout on a spawned process ends the whole process tree.
- Proposed change: On Windows kill the tree (taskkill /T /F on the pid) and resolve on the timer.

### A9-034: Core read failures are swallowed with no log line

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk low

- Where: `app/src/main/core/render/assetStack.ts`
- Claim: Several core readers catch a read or listing error and return null or nothing, so a locked or corrupt file looks like a missing one and cannot be diagnosed from the log.
- Evidence: Bare catch with no log in: AssetStack.read; search/folderWalk.ts walk; search/textSearch.ts walkWorkspace and readText; search/archiveSearch.ts entry read; structures/structureCatalog.ts walkData; tags/liveTags.ts walk and consider; tags/tagLayers.ts listJsonFiles, childDirNames, handleTag (recorded as malformed without the error), scriptsEditedAfter; render/liveIconImport.ts pngFiles and the namespace listing.
- Rule: the project conventions, Logging: every new failure path logs before it returns; the house logging standard, What to log: every swallowed error at warn
- Proposed change: Log each at warn with path and error (ENOENT excepted), once per job where the count can be large.

### A9-035: A failed mods report stays cached until the mods folder changes

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/main/index.ts`
- Claim: currentModReport caches the pending promise and never clears it on rejection, so one worker failure makes later callers get the same error.
- Evidence: index.ts currentModReport replaces modReport only when refresh is true, there is no entry, or modsFolderStamp differs. Callers passing refresh=false include launchPack (loaderNeeds), keybinds modNames, analysis modJars, scratch modJars and imagery modJar. The sibling cache walkOnce in ipc/handlers/files.ts does clear itself in a .catch.
- Rule: expected practice: a memoised promise is evicted when it rejects, so a transient failure is retried
- Proposed change: Add a catch that resets modReport when the cached promise is still the rejected one, as walkOnce does.

### A9-036: A failed pack switch closes the current pack but leaves its UI on screen

**Status: fixed 2026-12-26 for a missing or unreadable folder; a failure after the old pack is torn down still leaves the old UI on screen** · Severity medium · Effort small · Risk low

- Where: `app/src/main/index.ts`
- Claim: openWorkspace tears down the current workspace before the new folder is validated, so a throw from workspaces.open leaves the main process with no pack and its terminals killed while the window still shows the old pack.
- Evidence: index.ts openWorkspace calls closeWorkspace() and only then workspaces.open(path); services/workspaces.ts open() throws 'Not a folder' for a missing path (for example a recent entry whose folder was moved); renderer workbench.ts openWorkspace only adopts a new workspace when the call returns, so it keeps the old one. closeWorkspace resets all packServices, including terminals.killAll(). After it, FileService has no scope and refuses writes. Read from code, not reproduced.
- Rule: expected practice: validate the new target before tearing down the current one, so a failed action leaves the app as it was
- Proposed change: Check that the path is a readable folder (and resolve detection) before closeWorkspace(), or have open() prepare the session first and swap only on success; if it still fails, tell the renderer the workspace closed.

### A9-037: Internal errors behind refusing() leave no line in debug.log

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/main/mcp/scope.ts`
- Claim: refusing() turns any error, including a programming error, into a ToolRefusal without logging it, and the MCP call wrapper logs only errors that are not refusals.
- Evidence: scope.ts refusing has no log call; services/aiIntegration.ts #call runs `if (!(err instanceof ToolRefusal)) log.error(...)` and otherwise only log.trace, which goes to dev.log in developer mode only. refusing() wraps worldgen, guide, quest, jar, overrides and structure calls across assetTools, modTools, worldTools, questTools and writes. quests_inspect and quests_preview wrap their whole body in it. Invalid-argument replies in protocol.ts are not logged either.
- Rule: the project conventions Logging: every new failure path logs before it returns or rethrows; the house logging standard, What to log
- Proposed change: Have refusing() log at warn with the error object before wrapping (or have #call log every error result with its cause), and log rejected arguments.

### A9-038: An unreadable drafts file is overwritten by the next autosaved draft

**Status: fixed 2026-12-26 by the draft store fixes (A9-159, A3-010)** · Severity medium · Effort medium · Risk low

- Where: `app/src/main/services/commandLibrary.ts`
- Claim: All three builder draft stores write in place and read an unparsable file as an empty list, so one interrupted write followed by one autosave discards every saved draft.
- Evidence: commandLibrary.ts #writeDrafts, generators.ts #writeDrafts and spawnerStudio.ts #writeDrafts use writeFileSync on the target; each drafts() catches the parse error, returns [] and saveDraft/deleteDraft writes that list plus the new draft. The command and generator views autosave drafts (commandStore.ts saveDraftSoon, GeneratorView.tsx generators.saveDraft). ipc/handlers/builders.ts reports the unreadable store to the window but nothing stops the next save.
- Rule: the house data and schemas standard, Writes: atomic, and keep the previous version before overwriting user documents
- Proposed change: One draft store class that writes atomically, validates with a zod schema and a version, and on a parse failure renames the file aside (or refuses to write) instead of replacing it.

### A9-039: A journal that fails to read or parse costs the whole undo history

**Status: fixed 2026-12-26; nothing on screen says when undo history is off** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/editHistory.ts`
- Claim: A transient read error, a damaged journal or one written by a newer version is replaced by an empty journal, after which every blob is swept and the next edit overwrites the file.
- Evidence: editHistory.ts open()/#load/#parse all fall back to emptyJournal(); attach() then runs #sweep, which removes every blob file not listed in journal.blobs (all of them), and #save() overwrites journal.json at the next commit. journalSchema requires version: z.literal(1), so a newer version takes the same path.
- Rule: the house data and schemas standard, Saved data is versioned: 'A file from a newer version ... is opened read-only with a notice, never rewritten'
- Proposed change: On any read or parse failure other than a missing file, keep history read-only or rename journal.json aside, and skip #sweep and #collect. guidePresets.ts already handles the newer and broken cases this way.

### A9-040: Issue rebase can drop parked rows when the issue store is unreadable

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/issues.ts`
- Claim: When issues.json cannot be read, rebase moves parked rows out of untracked.json, writes that file, and then store.save() throws, so the restored rows are on neither disk file.
- Evidence: IssueStore.#load() leaves rows empty after a read error and save() throws 'Refusing to overwrite'. #rebase() deletes restored entries from `untracked`, writes untracked.json with writeAtomicAsync, and only then calls this.#o.store.save(). The empty rows also make every parked row of a tracked repository look restorable. Read from the code; not reproduced.
- Rule: expected practice: a move between two files writes the destination first and removes from the source only after that succeeded.
- Proposed change: Call store.save() (or check the store's load error) before rewriting untracked.json, and abort the rebase when the store did not load.

### A9-042: An unreadable crash-recovery file is overwritten instead of kept

**Status: fixed 2026-12-28** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/recovery.ts`
- Claim: If the live recovery file left by a crash cannot be parsed, it is marked as this session's own and the next stash writes over it.
- Evidence: recovery.ts #adopt(): readHeld returns null both for a missing file and for a corrupt one; the null branch adds the key to #ours, after which stash() writes &lt;key&gt;.json over the old content (or removes it when there are no unsaved documents). writeAtomic there renames without flushing, so a power loss can leave exactly such a file.
- Rule: the house error handling standard, "Preserving unsaved work"; the house data and schemas standard, "Writes"
- Proposed change: Tell a missing file from a corrupt one; move a corrupt file to a .bad name before writing and tell the user it exists; flush before rename.

### A9-043: Two worldgen runs can start at once while the evaluator is stopping

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk medium

- Where: `app/src/main/services/scratchServer.ts`
- Claim: generate() and bootCheck() check that no run is going, then await the evaluator stopping before they mark themselves as running, so a second request passes the check and both use one game folder.
- Evidence: scratchServer.ts generate(): #preflight tests #child and #run.phase, then 'await this.#evaluatorStopped()' (which can last up to STOP_LIMIT_MS, 120 s), and only afterwards sets phase 'preparing'. bootCheck() has the same order and is reachable from MCP (mcp/worldTools.ts) while worldgen.generate is reachable from the UI. startEvaluator() in that window also resets #evalStopWanted to false, which the waiting loop does not set again.
- Rule: expected practice: a single-flight guard is taken before the first await, or two runs mirror and delete in the same folders
- Proposed change: Set a busy flag synchronously right after #preflight (and have #preflight and startEvaluator test it), clearing it on every exit path.

### A9-044: A failed asset stack open stays cached, so structure models keep failing

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/structureScenes.ts`
- Claim: If AssetStack.open rejects once, the rejected promise stays cached under the same key and every later structure or preview lookup fails until a listed jar changes or the app restarts.
- Evidence: structureScenes.ts #resolver() only replaces #open when the layout key differs and never clears it on rejection. structureLibrary.ts #load and worldgenLibrary.ts #load both reset their cache in a catch handler. Also assets() and models() read this.#open! again after awaiting, while noteChanges() can set #open to null in between.
- Rule: the house error handling standard, "Handling an error"
- Proposed change: Drop #open when ready rejects and log it; hold the awaited entry in a local instead of re-reading #open.

### A9-045: Themes, drafts and several records are written in place, not atomically

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/themes.ts`
- Claim: A crash or full disk during these writes leaves a truncated file the app then cannot read.
- Evidence: Direct writeFileSync over the existing file in themes.ts #write (custom themes, user data), spawnerStudio.ts #writeDrafts, worldgenLibrary.ts #saveDrafts, scratchServer.ts exclude() (excluded mods) and record() (talia-run.json), structureLibrary.ts #remember (samples index) and recipeLayouts.ts (talia-derived.json).
- Rule: the house data and schemas standard, "Writes" (atomic)
- Proposed change: Route these through one atomic write helper.

### A9-047: About lacks publisher, contact, licences and policy links

**Status: open, held until the public release by decision 2026-12-28** · Severity medium · Effort medium · Risk low

- Where: `app/src/renderer/src/commands.ts`
- Claim: About shows version, build, runtime versions and data folder only, and there is no licences screen or privacy statement anywhere in the app.
- Evidence: showAbout() read; no match for licence, license or privacy in app/src renderer or main beyond unrelated words; electron-builder.yml ships no third-party notices step.
- Rule: the house release must-haves R1, R2, R3, R7, R9
- Proposed change: Add an About view with publisher, contact, commit, licence, privacy and changelog links, and generate the licences list at build time.

### A9-048: Deleting an open NBT or region file raises a crash report

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/editor/documents.ts`
- Claim: When an open NBT or region file disappears, refreshChanged reloads it, the load rejects and nothing catches it, so it becomes an unhandled rejection and the remaining documents are not refreshed.
- Evidence: documents.ts refreshChanged(): for kind nbt/region and mtime === null it awaits reloadDocument, which calls handler.reload; nbtDocs.ts load() and regionDocs.ts load() call nbt.open / region.open with no catch (only openDocument catches). App.tsx calls it as `void refreshChanged(paths)`, and appCrash.ts turns unhandledrejection into a crash report. Read from the code; not reproduced.
- Rule: the house error handling standard: an expected failure is caught where it happens and logged, not reported as a crash
- Proposed change: Set kind 'missing' for a deleted nbt/region file and catch per document inside the loop, logging the uri.

### A9-049: Arrow keys in the command palette move the selection out of sight

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/shell/Palette.tsx`
- Claim: The palette never scrolls the selected row into view, so keyboard navigation past the visible rows selects and runs entries the user cannot see.
- Evidence: Palette.tsx has no ref on .palette-list and no scrollIntoView; theme.css .palette-list is max-height 420px with overflow-y auto. The list holds up to 80 files or every enabled command (commands.ts defines well over 100). Breadcrumbs.tsx's picker does scroll its cursor row.
- Rule: expected practice: keyboard selection stays visible
- Proposed change: Scroll the .selected row into view (block: 'nearest') when selected changes.

### A9-050: A render error in any panel view orphans every running terminal process

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk medium

- Where: `app/src/renderer/src/shell/Panel.tsx`
- Claim: TerminalPanel sits inside the same error boundary as the other panel views, so one of them failing unmounts the terminals without stopping their processes and the remount starts new ones.
- Evidence: Panel.tsx wraps TerminalPanel, ProblemsList, Output, HistoryList and the MCP page in one ViewBoundary. TerminalPanel.tsx's TerminalView cleanup (return of the [tab.key] effect) disposes xterm but never invokes terminal.kill (only closeTerminal does), and on remount start() calls terminal.create again for the same tab. main stops them only on workspace close, page reload or quit. The Workbench boundary in App.tsx has the same effect for errors elsewhere in the workbench.
- Rule: the house error handling standard, 'Catching crashes': an ErrorBoundary around each view
- Proposed change: Give TerminalPanel its own boundary and each other panel view one of its own; kill or reattach the PTY when a TerminalView unmounts.

### A9-051: Renaming an open file or folder in Explorer can recreate the old path

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/Explorer.tsx`
- Claim: Explorer renames on disk first and only then closes a matching file tab, so saving unsaved text writes the old path again, and tabs under a renamed folder keep pointing at the old paths.
- Evidence: Explorer.tsx finishRename: files.rename, then closeEverywhere(open.uri) only when entry.kind is 'file'; closeTab offers to save a dirty document to its original path; main/services/files.ts write() skips the conflict check when the file is missing (current === null) and writes it. A folder rename touches no tabs, while trash() in the same file does handle descendants. Not reproduced in a running app.
- Rule: expected practice: a rename carries the open document and its unsaved text to the new path
- Proposed change: Before renaming, settle or move every dirty document under the path, then retarget all tabs under it to the new path.

### A9-052: Failed reads show as empty or missing data

**Status: fixed 2026-12-28** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/WorldsView.tsx`
- Claim: Several views turn a failed request into an empty result, so the user is told there are no worlds, or that an item or fluid is not in the index, when reading failed.
- Evidence: WorldsView.tsx refresh: catch returns [] and the view prints 'No worlds in .../saves'. ItemsView.tsx Detail and FluidsView.tsx FluidPane: the rejection handler sets null, shown as 'is not in the index' / 'is not in the fluid list'. RecipesView.tsx RecipesSidebar sets recipe types to []. Main logs the failure in ipc/dispatcher.ts, but the screen does not say it failed.
- Rule: the house design system standard, 4. Screen rules (empty and error are separate states)
- Proposed change: Keep an error value in each of these and show what failed with a Try again action, as BuildersSidebar does.

### A9-053: Generator edits made just before leaving the tab are dropped

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/generators/GeneratorView.tsx`
- Claim: The generator draft is saved on an 800 ms timer that the unmount cleanup cancels, so edits typed within 800 ms of switching or closing the tab are not saved.
- Evidence: GeneratorView.tsx draft effect: setTimeout(saveDraft, 800) with a cleanup that only clearTimeouts; EditorArea.tsx renders GeneratorView with key={target} only while it is the active tab, and on remount values come from the stored draft.
- Rule: the house error handling standard, Preserving unsaved work
- Proposed change: Flush the pending draft in the unmount cleanup, or keep the form state in a store as CommandView does with commandLines.

### A9-054: JSON field reformats itself while being typed in

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/generators/SchemaForm.tsx`
- Claim: JsonInput replaces the textarea text with the pretty-printed form as soon as a keystroke makes the JSON valid, which moves the caret to the end mid-edit.
- Evidence: onChange parses and calls the parent on every valid keystroke; the new value changes `shown`, and the effect on [shown] calls setText(shown). Changing a number from 1 to 12 inside an object is valid after the first digit, so the box is rewritten in canonical form and the second digit lands after the closing brace. JsonInput is used for Other fields, json and pattern nodes, stack components, custom ingredients and conditions.
- Rule: expected practice: a controlled text field never rewrites what the user is typing.
- Proposed change: Remember the last value the field itself emitted and skip the resync when the incoming value equals it (or resync only on blur).

### A9-056: Load failures show as empty results or a spinner that never ends

**Status: fixed 2026-12-28** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/library/LibraryModView.tsx`
- Claim: Where a load fails, several views show an empty state or keep saying they are reading, with no error and no retry.
- Evidence: library.classes failure renders "No classes."; library.skipped and issues.packSuggestions failures render as none; library.decompiler failure hides the decompile controls; GuideParts Recipes stays on "Looking up" when guideme.recipes rejects; KeybindsSidebar and KeybindsView stay on "Reading the pack keybinds" when keybinds.state fails (keybindStore only logs); LibrarySidebar StatusLine stays on "Reading" when library.status fails. The main process logs the throw, but the screen does not say it.
- Rule: the house design system standard, "4. Screen rules": loading, empty, error and full states are all designed.
- Proposed change: Keep an error value beside the data in each of these and render it with a Try again button, as GuidesTab does.

### A9-057: Failed IPC calls with no catch show nothing and file a crash report

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/quests/QuestBoard.tsx`
- Claim: A rejected quest save, mod report or image target call is unhandled, so the user gets no message and the renderer records it as a crash.
- Evidence: SaveBar chains saveQuestEdits().then().finally() with no catch, and saveQuestEdits awaits invoke without one. ImageryView calls void invoke("mods.report").then, void invoke("imagery.target") twice without a rejection handler, and pickFile awaits imagery.pickImage bare. appCrash.ts turns every unhandledrejection into appCrash.report, so the next start says TALIA crashed.
- Rule: the house error handling standard, "Handling an error": every expected failure is caught where it happens, logged and turned into a message.
- Proposed change: Wrap these calls in attempt() from api.ts, which already logs and notifies.

### A9-058: A quest book reload asked for during a load is silently dropped

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/quests/questStore.ts`
- Claim: A quests.changed event or workspace switch that arrives while loadQuests is in flight returns the old promise, so the older book stays on screen until another change.
- Evidence: loadQuests returns the pending promise through loading ??= and nothing re-runs it afterwards. Both on('quests.changed') and the workspace subscription call it; the subscription first sets the book to undefined, then the in-flight result of the previous request is stored. Read in code, not reproduced.
- Rule: expected practice: a coalesced refresh runs once more when a change arrives mid-flight, or drops stale answers by sequence number as rewardStage.ts and questEditStage.ts do
- Proposed change: Keep a generation counter or a 'run again' flag in loadQuests and discard answers from an earlier generation.

### A9-059: Folder lists and path fields in Settings cannot be typed into normally

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/settings/parts.tsx`
- Claim: FolderList removes a new empty line as soon as Enter is pressed and PathInput strips a trailing space on every keystroke, so a second folder or a path with spaces cannot be typed.
- Evidence: Both inputs are controlled: the textarea shows value.join('\n') of the trimmed, filtered list, and PathInput stores e.target.value.trim(); SettingsView's set() keeps the value as given. FolderList is used 6 times in SettingsView and PathInput in SettingsView, ConventionField and GithubTab. GithubTab keeps local text state for its own multi-line fields, which avoids this. Read in code, not run.
- Rule: expected practice: a text field keeps what the user types and normalises on blur or save
- Proposed change: Hold the raw text in local state inside FolderList and PathInput (as GithubTab does for links and owners) and trim on blur.

### A9-060: Trial spawner loot odds are cached forever, across packs and file edits

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/spawners/ConfigEditor.tsx`
- Claim: The spawner editor shows loot odds from the first lookup for a table id for the rest of the session, including another pack's odds.
- Evidence: oddsCache is a module Map keyed by the loot table id only. The only delete is in the rejection handler (a search for oddsCache across app/src finds lines 28-42 of this file only). Nothing clears it on workspace change, index rebuild or file change, and a resolved null stays cached.
- Rule: expected practice: a cache of pack-derived facts is keyed by workspace and index build, or cleared when either changes.
- Proposed change: Clear the map on workspace change, index status change and loot table file changes, or include the index builtAt and root in the key; do not keep null results.

### A9-061: Trading editors keep showing old lang values after a pack switch or lang edit

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/trading/TradeScreen.tsx`
- Claim: useLang caches every found lang value for the whole session, so villager names, level names and echo text stay stale after the lang file changes or another pack is opened.
- Evidence: langCache is a module Map keyed by lang key only; only null results are deleted (line 36) and a search for langCache finds no other use. The effect re-runs on index readiness but hits the cache. Used by TradeScreen, TradeBook and EchoEditor (useComponentLang, ShopCard), where EchoEditor shows the value as the current translation of a key.
- Rule: expected practice: a cache of pack-derived facts is cleared when the pack or its files change.
- Proposed change: Clear the cache on workspace change and on a lang file change in files.changed, or key it by root and index builtAt.

### A9-062: MCP tool arguments that are misspelled are dropped without a word

**Status: fixed 2026-12-26; write and game tools refuse unknown arguments, read tools ignore and log them** · Severity medium · Effort medium · Risk medium

- Where: `app/src/shared/mcpCommon.ts`
- Claim: Every MCP tool input is a plain z.object, which strips unknown keys, so a misspelled optional argument is ignored and the tool runs with the default.
- Evidence: handleMessage in app/src/main/mcp/protocol.ts calls tool.input.safeParse on the arguments; the definitions in the mcp*Tools.ts files use z.object, never strictObject. For example live_insert with 'simulat: true' would insert for real. protocol.ts already carries an ARG_ALIASES table for jars_class, jars_refs and recipes_lookup, which shows callers do send other names.
- Rule: the house data and schemas standard, Schemas at every boundary (parse at the edge; a failed parse returns a usable error)
- Proposed change: In handleMessage compare the argument keys with the tool's shape and refuse (at least for write and game tools) naming the unknown key and the valid ones.

### A9-064: live_assistant report limit has its maximum and default swapped

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/shared/mcpLiveTools.ts`
- Claim: live_assistant declares its limit as maximum 20 with default 200, so a client asking for 21 to 200 reports is refused while leaving it out returns 200.
- Evidence: mcpCommon.ts defines mcpLimit(max, fallback); mcpLiveTools.ts live_assistant calls limit(20, 200), and zod applies a default without checking it against max. The generated description reads 'Most results to return (1-20, default 200)'. app/src/main/mcp/live.ts case 'reports' slices by input.limit. It is the only limit(...) call in the MCP tool files whose default exceeds its maximum.
- Rule: expected practice: a schema default lies inside the schema's own range
- Proposed change: Change to limit(200, 20), and have mcpLimit throw at load when fallback exceeds max.

### A9-066: An unreadable hidden-problems file is overwritten on the next hide

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/shared/problems.ts`
- Claim: If the problem-ignores file does not parse, the next hide or restore writes a new file holding only that one change, and entries that fail the schema are dropped silently.
- Evidence: app/src/main/services/problemIgnores.ts #read returns an empty list when parseProblemIgnores throws (bad JSON, for example merge markers), and change() builds 'next' from that #read() and writes it over the file. parseProblemIgnores also drops invalid rules and problems through filter and flatMap with no log line, and the file has no version field.
- Rule: the house baseline, Logging is part of done (every failure path logs); the house data and schemas standard, Writes (keep the previous version before overwriting)
- Proposed change: Make change() refuse to write when the file exists but did not parse, log each dropped entry, and add a version.

### A9-067: One bad value in settings.json discards every setting; file has no version

**Status: fixed 2026-12-28: saving works after a load error, with a .bak and a notice that says what each setting accepts** · Severity medium · Effort medium · Risk medium

- Where: `app/src/shared/settings.ts`
- Claim: The settings schema has no version field and almost no per-field fallback, so a single out-of-range or unknown value makes the whole file load as defaults and blocks every save.
- Evidence: app/src/main/services/settings.ts #load returns defaultSettings() when settingsSchema.safeParse fails, and save() then throws until the file is fixed. In settings.ts only updates.intervalMinutes and launch.priority, prefer and environments have .catch (4 fields); enums such as terminal.cursorStyle or editor.saveEntryKey and ranged numbers such as editor.fontSize do not. A file written by a newer build with one new enum value is rejected whole.
- Rule: the house data and schemas standard, Saved data is versioned
- Proposed change: Add a version field with migrations, and give each leaf or section a .catch that logs the rejected path, keeping the rest of the file.

### A9-069: Corpus cases pass silently when their file is missing

**Status: fixed 2026-12-27** · Severity medium · Effort small · Risk low

- Where: `app/test/corpus/keybinds.test.ts`
- Claim: Some corpus cases return early when the measured file is absent, so the run reports them as passed.
- Evidence: keybinds.test.ts returns on a missing file, and questCorpus.test.ts does the same with 'if (!a) return'.
- Rule: the house testing standard, Rules
- Proposed change: Use ctx.skip() so a case that checked nothing is reported as skipped.

### A9-070: Instance detection test fails instead of skipping when an instance changes

**Status: fixed 2026-12-27; loader versions re-measured, and a row skips when its file no longer holds the version** · Severity medium · Effort small · Risk low

- Where: `app/test/corpus/machineFacts.test.ts`
- Claim: Each detection row asserts the launcher, profile and version label of an installed instance and has no missing-path or drift skip.
- Evidence: The suite skips only when TALIA_FIXTURES is unset; a removed instance makes detection throw and an updated loader changes the asserted label. The curseforge, instance-json and moddev rows failed in the 2026-12-25 baseline. Which of these caused each failure was not checked.
- Rule: the house testing standard, Rules (fixtures referenced by path and hash in a manifest)
- Proposed change: Skip a row whose path is gone or whose version file hash differs from the manifest, and report it as drifted.

### A9-071: Worn-armour fact is measured from a live player save

**Status: fixed 2026-12-27; the armour fact points at another save, and skips if that save changes** · Severity medium · Effort small · Risk low

- Where: `app/test/corpus/machineFacts.test.ts`
- Claim: The test reads a mutable player .dat of a dev world and expects four armour slots, so playing that world can fail it.
- Evidence: It expects items in slots 100-103 of files().armorPlayer; no hash is compared and nothing skips when the player removed armour or the world was reset. It was a 2026-12-25 baseline failure.
- Rule: the house testing standard, Rules (real files referenced by path and hash in a manifest)
- Proposed change: Record the save's sha256 in the manifest and skip when it differs, or assert against a synthetic player file built from the measured layout.

### A9-072: NBT corpus fails on an updated jar where it skips other drift

**Status: fixed 2026-12-27; the manifest was rebuilt from the current jars** · Severity medium · Effort small · Risk low

- Where: `app/test/corpus/nbtCorpus.test.ts`
- Claim: World files and regions that changed are counted as drifted, but a missing or replaced mod jar makes the structure-template test fail.
- Evidence: ZipArchive.open(jar.path) throws for a renamed jar and a changed entry is counted as a parity failure; the manifest's jar size is parsed but never compared. The structure-template case failed for two instances in the 2026-12-25 baseline (cause not checked). report() also passes when every entry drifted, since expected minus drifted is zero.
- Rule: the house testing standard, Rules (real files referenced by path and hash in a manifest)
- Proposed change: Compare the jar's size or hash first, push all its entries to drifted when it differs or is missing, and fail when drift leaves nothing checked.

### A9-073: Worldgen library goldens break when the installed jar is updated

**Status: fixed 2026-12-27; the failures were a real defect with Lithostitched 1.8.1, fixed in the version table and the density code** · Severity medium · Effort small · Risk low

- Where: `app/test/corpus/worldgenLibrary.test.ts`
- Claim: The golden names a jar file inside an installed instance, so a mod update makes its cases fail instead of skip.
- Evidence: ZipArchive.open(golden.jar) has no existence or hash check; the three 1.21.1 lithostitched cases failed in the 2026-12-25 baseline (the exact cause was not checked).
- Rule: the house testing standard, Rules (real files referenced by path and hash in a manifest)
- Proposed change: Store the jar's sha256 beside the golden and skip with a drift message when the file is missing or differs.

### A9-074: Worldgen stage test checks only its run list before comparing

**Status: fixed 2026-12-28 for mod jars; the vanilla jar is not hashed** · Severity medium · Effort medium · Risk low

- Where: `app/test/corpus/worldgenStages.test.ts`
- Claim: The test skips only when the runs JSON is missing, while the region folders, pack paths and mod jars it lists are used unchecked.
- Evidence: run.packs, run.mods, the region folders, the vanilla jar and the golden are never tested for existence or content before zero-difference assertions; both profiles failed in the 2026-12-25 baseline (cause not checked).
- Rule: the house testing standard, Rules (real files referenced by path and hash in a manifest)
- Proposed change: Verify every referenced path and a hash per jar before the run, and skip with the drifted path named.

### A9-075: Echo corpus test pins the exact content of one private pack

**Status: fixed 2026-12-27; re-measured against the current mod jars** · Severity medium · Effort medium · Risk low

- Where: `app/test/echoes.test.ts`
- Claim: A corpus test asserts hard-coded counts and one specific stray key from a local test pack, with no hash or drift check.
- Evidence: Any edit to the pack or a mod update fails the test; it was one of the baseline failures and skips only when the manifest entry is absent.
- Rule: the house testing standard, Rules (real files referenced by path and hash in a manifest)
- Proposed change: Record file hashes and expected counts in the manifest, skip on drift, and move the stray-key case to a synthetic fixture.

### A9-076: A check overwrites and then deletes world account files

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: performance harness (dev only)
- Claim: A check script overwrites fixed account and config files in a test world and deletes them afterwards without backing up what was there.
- Evidence: The files are written at fixed paths and removed in the cleanup block; only the two global config files are backed up.
- Rule: expected practice: a test restores what it touches
- Proposed change: Back up any existing file before writing and restore it, or refuse to run when one exists.

### A9-077: A check edits a real mod jar and restores it only on success

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: performance harness (dev only)
- Claim: A check script appends to a mod jar in a test pack and restores it only if the steps in between succeed.
- Evidence: The jar is backed up, modified and copied back inline; the cleanup block does not restore it.
- Rule: expected practice: a test restores what it touches, on every exit path
- Proposed change: Wrap the modification in its own try/finally, or modify a copy.

### A9-144: Published test uses a private pack name as its sample folder

**Status: fixed 2026-12-27** · Severity medium · Effort small · Risk low

- Where: `app/test/locations.test.ts`
- Claim: A published test uses a private pack name as its sample folder names.
- Evidence: app/test/locations.test.ts builds its sample roots from that name, with and without a numeric suffix.
- Rule: the project conventions, Open source: only app/ is published: nothing in app/ names a private pack.
- Proposed change: Rename the sample folders to neutral names.

### A9-145: Stdio bridge test skips silently without a build and tests a stale one

**Status: fixed 2026-12-27** · Severity medium · Effort small · Risk low

- Where: `app/test/mcp.test.ts`
- Claim: The only end-to-end test of the stdio bridge runs the built out/main/mcpBridge.js, so it is skipped on a checkout with no build and otherwise tests whatever was last built.
- Evidence: mcp.test.ts sets bridge = join(__dirname, '..', 'out', 'main', 'mcpBridge.js') and uses it.skipIf(!existsSync(bridge)); app/package.json has "test": "vitest run" with no build step before it.
- Rule: expected practice: a unit test exercises the current source; a skip or a stale artifact lets a broken bridge pass, and the house testing standard (Recording verification) counts the run as evidence.
- Proposed change: Build the bridge entry from source into a temp folder in the test's setup (or spawn the TypeScript source through a loader) so the test never depends on out/.

## Low severity

### A9-026: Installer turns update checks off unless the user ticks a box

**Status: fixed 2026-12-28 by decision: the installer's box starts ticked, and the spec says so** · Severity low · Effort small · Risk low

- Where: `app/installer/installer.nsh`
- Claim: A fresh interactive install writes updatesCheck false when the unticked-by-default box is left alone, so most users never learn about fixes.
- Evidence: taliaCheckUpdates starts empty so the box is unchecked; taliaDataPageLeave stores its state and customInstall writes the choice for new data folders, overriding the settings default (true when an update source is built in). The page text says off by default.
- Rule: the house release must-haves R14: a desktop app checks for a newer release at start
- Proposed change: Tick the box by default (or drop it and keep the Settings switch), so the check runs unless the user turns it off.

### A9-033: A child that exits before reading stdin raises an uncaught exception

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/release/git.ts`
- Claim: runGitBytes and runHeadless write to child.stdin with no error listener, so a closed pipe becomes an uncaughtException in the main process.
- Evidence: A scratch script that ended an 8 MB input into a child that exited at once received uncaughtException EOF. git.ts sends pathspec lists and blame --contents text this way; aiCommit.ts sends the diff prompt. Small inputs were not tested.
- Rule: the house error handling standard, Handling an error: an expected failure is caught where it happens; a crash is always a bug.
- Proposed change: Attach child.stdin.on('error', ...) in both spawn helpers, log it, and let the close code report the failure.

### A9-078: Changelog releases have no dates

**Status: closed 2026-12-28 by decision: headings get a date from the public 1.0.0 on, and they are typed by hand** · Severity low · Effort small · Risk low

- Where: `app/CHANGELOG.md`
- Claim: Only the first release heading carries a date.
- Evidence: Every version heading from 0.28.1 back to 0.2.0 has no date; 0.1.0 does.
- Rule: the house release standard, Changelog: one section per version with date
- Proposed change: Add the date to each heading and have the version bump write it.

### A9-079: Several companion outputs are written in place, not atomically

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/common/src/main/java/app/talia/companion/common/ExportFolder.java`
- Claim: A game crash mid write can leave truncated entity, conflict, datapack or inventory snapshot files, the last replacing a good one.
- Evidence: writeCompact (entity meshes, recipe-conflicts.json), RecipeSink.WorldPack.put and LiveInventory.save (NbtIo.writeCompressed over an existing name) write the target directly, while writeJson and the draft sink use temp plus move.
- Rule: the house baseline, Data: writes are atomic (temp file + rename)
- Proposed change: Route them through one temp-and-move helper.

### A9-080: A linkage error in a live request gets no reply and no companion log line

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/common/src/main/java/app/talia/companion/common/LiveChannel.java`
- Claim: respond() catches only Exception, so an Error thrown on the request thread (a mod API that changed, a missing class) kills the thread and the caller sees a closed connection.
- Evidence: respond() has catch (Exception e); serve() catches only IOException. Handlers such as LiveAe2Crafting and JeiOps call optional mod APIs directly on the request thread before hopping to the game threads.
- Rule: the house error handling standard, Handling an error: a failure is caught where it happens, logged and turned into a message
- Proposed change: Catch Throwable (rethrowing VirtualMachineError), log it with the op and return the failure reply.

### A9-082: machine.state labels any block with fuel and temperature a melter

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/LiveMachines.java`
- Claim: A guess from two private field names is reported as fact.
- Evidence: state() calls melter() for any block entity with numeric fields named fuel and temperature, which sets kind = melter and asserts whether it is heated; no mod or class is checked.
- Rule: the project conventions, Code rules: jar-derived facts and guessed facts are displayed differently
- Proposed change: Match the intended class or mod id, or mark the reply as guessed.

### A9-083: Several companion failure paths swallow errors without logging

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/review/ReviewFiles.java`
- Claim: Malformed or unreadable inputs are ignored with no line in the game log.
- Evidence: ReviewFiles.readSession and readState, and ReviewSession.parse, return Optional.empty() on IOException or RuntimeException; ConflictExport.facts returns null on RuntimeException or LinkageError; RecipeCodecs.templateOfType ignores every candidate that throws; LiveMi.components continues past a failed field read.
- Rule: the house logging standard, What to log: every swallowed error at warn, unless expected and meaningless
- Proposed change: Log at warn (or debug where the failure is routine) with the file or recipe id; keep the silent path only for a file that does not exist.

### A9-084: Several companion failure paths are swallowed without a log line

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveBlocks.java`
- Claim: A number of catch blocks in the companion drop the error, so a feature stops working with nothing in the game log to explain it.
- Evidence: LiveBlocks.holdEnergy removes an energy hold on RuntimeException with no log; LiveCreative.select ignores Reflect.Missing on the page switch; LiveInventory curiosHandler, curiosTag and loadCurios return null or false silently; ReviewFiles.readSession and readState and ReviewSession.parse return empty on a parse or read failure, so a malformed review session simply never starts; RecipeCodecs.templateOfType and RegistryExport.fluidJson ignore exceptions. Same files in the 1.21.1 tree.
- Rule: the house logging standard, What to log (every swallowed error at warn)
- Proposed change: Log each at warn with the block position, file or id, leaving only expected absences (no session file) silent.

### A9-085: Error and tool text use a non-neutral asset namespace as the example

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveQuestEdits.java`
- Claim: A companion error message and the matching tool text give a texture example in a non-neutral namespace instead of a neutral one.
- Evidence: The same example string appears in both companion version trees and in the two app files that describe the live quest tool.
- Proposed change: Use a neutral example namespace such as mypack:textures/quests/title.png.

### A9-086: options.txt and inventory snapshots are overwritten without temp and rename

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveWindow.java`
- Claim: The companion rewrites the game options file and named inventory snapshots in place, so a crash or full disk during the write leaves a truncated file.
- Evidence: LiveWindow.writeLines uses Files.write on options.txt; LiveInventory.save uses NbtIo.writeCompressed straight onto the named snapshot. ReviewFiles.write in the same mod already writes a .tmp file and moves it with ATOMIC_MOVE.
- Rule: the house baseline, Data (writes are atomic: temp file and rename)
- Proposed change: Move the temp-and-move helper from ReviewFiles to companion/shared and use it for these writes.

### A9-087: One failed read of the session file permanently ends a running quest review

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/review/ReviewController.java`
- Claim: If the session file changes and a single read or parse fails, the controller drops the review and remembers its id as finished, so a later good read of the same file is ignored.
- Evidence: reload() records the new modification stamp before reading; an empty result while a session is running calls clear(), which sets finishedId to the session id; a later read with that id returns at the finishedId check. Whether the external writer of the file replaces it atomically was not checked.
- Rule: expected practice: a transient read failure keeps the current state and is retried
- Proposed change: Clear only when the file is gone; on a read or parse failure keep the session, leave the stamp unchanged so the next poll retries, and log at warn.

### A9-088: The companion has no tests at all

**Status: fixed 2026-12-28: 29 JUnit tests in a test source set of the mod's own** · Severity low · Effort medium · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/review/ReviewTimeline.java`
- Claim: None of the companion logic, including code with no game dependency, is covered by a test.
- Evidence: No file matches app/companion/**/src/test/**/*.java, and no gradle or build.mjs file declares a test dependency or task. ReviewTimeline, ReviewSession.parse and ids, and LiveFit.scale are plain Java that could be tested without the game.
- Rule: the house baseline, Testing and verification
- Proposed change: Add a JUnit source set to companion/shared, move the game-free classes there and cover them.

### A9-089: Builds carry no commit id

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/installer/dist.mjs`
- Claim: The build stamp is a timestamp only, so the startup log line and crash reports cannot say which commit a build came from.
- Evidence: dist.mjs sets TALIA_BUILD to a date; main/index.ts logs version and build. Commit ids are kept only in the publisher's ledger file.
- Rule: the house release standard, Versions: version and commit are in the startup log line and every crash report; the house release must-haves R9
- Proposed change: Stamp git rev-parse --short HEAD beside the time and log it.

### A9-090: Shipped default ignore list hard-codes third-party recipe types users cannot remove

**Status: closed 2026-12-28: the mod is public, so this is not a leak** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/audit/conflictIgnores.ts`
- Claim: The built-in recipe-conflict ignore list is hard-coded mod knowledge that users cannot remove.
- Evidence: core/audit/conflictIgnores.ts lists 26 third-party recipe types in code and they are always merged with the user's own list.
- Rule: expected practice: a built-in default a user cannot remove is data, not code
- Proposed change: Ship the list as a rules JSON file and let a pack override it.

### A9-091: Several directory and file read failures are swallowed without a log line

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/contentSync/syncSources.ts`
- Claim: Failures to list a folder are turned into an empty result silently, so a permission or lock problem looks like missing content.
- Evidence: Bare catch blocks with no log: syncSources.ts readEntryFolder, isFile and isDir; installedMods.ts readdir and stat (the sync then reports 'no jars'); auditInputs.ts filesUnder; fileCatalog.ts walkFiles. An entry file that fails to read is also left out of both 'entries' and 'unreadable', so the sync plan treats it as absent.
- Rule: the house logging standard 'What to log': every swallowed error at warn unless expected and meaningless
- Proposed change: Stay silent only for ENOENT (core/fsErrors.ts isMissing), log the rest at warn with the path, and list an unreadable entry file under 'unreadable'.

### A9-093: Version and quest file extension mapping is hard-coded in detection

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/instances/detectInstance.ts`
- Claim: Instance detection maps quest file extensions to literal Minecraft versions instead of reading the version table.
- Evidence: fromQuestFiles names both versions and both extensions itself.
- Rule: the project conventions, Code rules: version dialect is never inferred inside a feature; it comes from versionTables.ts
- Proposed change: Derive the guess from each profile's quest file extension in versionTables.ts.

### A9-094: Unguarded JSON.parse inside process-list callbacks

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/instances/launcherClose.ts`
- Claim: Malformed PowerShell output would throw inside the execFile callback, becoming an uncaught exception instead of a rejected promise.
- Evidence: The same pattern is in launcherClose.ts listProcesses and launcherLoader.ts listLauncherProcesses: JSON.parse runs in the callback with no try. Not reproduced.
- Rule: the house error handling standard, Handling an error
- Proposed change: Wrap the parse in try and reject with the cause.

### A9-095: Quest folder path is hard-coded outside the version table

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/quests/questBook.ts`
- Claim: The quest book folder is a constant in questBook.ts rather than a version profile value.
- Evidence: QUEST_FOLDER is imported by services/questStudio.ts; a grep of versionTables.ts for ftbquests finds nothing.
- Rule: the project conventions, Code rules: every path, folder name and quest file layout comes from versionTables.ts.
- Proposed change: Move the folder into VersionProfile['quests'].

### A9-096: Unreadable quest files are dropped with no log and no error

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/quests/questBook.ts`
- Claim: readQuestSources and listFiles swallow every read error, so a locked or forbidden file simply vanishes from the book.
- Evidence: Both use a bare catch that returns. The module has no logger. The book then lacks that file and the checks can report dangling dependencies that do not exist.
- Rule: the house logging standard, What to log: every swallowed error at warn unless expected and meaningless; the project conventions, Logging (always use it).
- Proposed change: Ignore ENOENT only; log and add a QuestBook error entry for anything else.

### A9-098: Workspace search silently stops at 60,000 files

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/search/textSearch.ts`
- Claim: walkWorkspace returns a plain list capped at 60,000 files, so search and the script check skip the rest without saying so.
- Evidence: walkWorkspace returns string[] with no truncated flag; workers/tasks.ts returns it for search and iterates it for the script check; services/fileSearch.ts sets truncated only from the match limit. folderWalk.ts, by contrast, returns a truncated flag. No instance was counted against the cap.
- Rule: expected practice: a capped result says that it was capped
- Proposed change: Return { files, truncated } and show it in the search summary and the log.

### A9-099: World scan failures are shown or swallowed without a log line

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/world/worldScan.ts`
- Claim: A level.dat that cannot be read is shown in the Worlds view but never logged, and a corrupt usercache.json or usernamecache.json is swallowed with no log.
- Evidence: worldScan.ts describeWorld() catch sets detail.levelError only; readPlayerNames() read() returns null on any error, missing or malformed alike. The module already has a logger (createLogger('world')) used only by readWorldSeed. WorldsView.tsx:164 shows levelError to the user; nbtWorkbench.world() adds no log.
- Rule: the house baseline, Logging is part of done: every failure path logs before it returns or shows an error
- Proposed change: log.warn with the file and error in both catches, staying quiet when the player cache file is simply absent.

### A9-102: Open in game failures are returned to the UI without a log line

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/ipc/handlers/quests.ts`
- Claim: quests.openInGame catches every error and returns it as a value, so the dispatcher does not log it either.
- Evidence: handlers/quests.ts catch block has no log call; dispatcher.ts logs only results with ok false, and this handler resolves normally. A refusal from the companion (LiveRefused) or a missing companion leaves no record in debug.log; transport errors are logged inside services/liveChannel.ts only.
- Rule: the house baseline, Logging is part of done: every failure path logs before it shows an error
- Proposed change: Log a warn with the quest id and reason in the catch block.

### A9-103: A new live_kubejs run deletes the script a background run still needs

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/mcp/liveKubejs.ts`
- Claim: placeScript removes every TALIA-owned script first, including one a background job placed and whose reload may not have read it yet, and the background path releases the game lease at once.
- Evidence: liveKubejs.ts placeScript calls dropOwned; live.ts liveKubejs returns right after starting runReload when background is true, so holding() ends while the reload runs. Not reproduced.
- Rule: expected practice: a running job keeps what it depends on.
- Proposed change: Skip files that belong to an unfinished job in kubeJobs, or hold the lease until the job ends.

### A9-104: Truncated diffs tell the caller to use an argument those tools lack

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/mcp/toolHelpers.ts`
- Claim: capped() always says to use "at", which only nbt_read has; overrides_status and worldgen_save_plan reuse it for diffs.
- Evidence: toolHelpers.ts capped appends: use "at" to read a smaller part. modTools.ts overrides_status and worldTools.ts worldgen_save_plan call it; outputTools.ts unifiedDiff patches the sentence with a regex replace.
- Rule: the house error handling standard: user-facing text says what to do next
- Proposed change: Pass the hint as a parameter of capped and drop the regex patch.

### A9-106: Repeat crashes return no report, and leftover .tmp reports are never pruned

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/appCrash.ts`
- Claim: A repeat inside 10 seconds returns null instead of the earlier report, so Copy report copies only the error text, and prune() ignores .tmp files from interrupted writes.
- Evidence: appCrash.ts report() returns null on a repeated signature and keeps no report text in #seen; #files() matches only crash-*.txt and *.dmp, and prune() removes only those.
- Rule: the house error handling standard, What not to report ('A repeat returns the earlier report') and The crash folder (pruning removes .tmp files)
- Proposed change: Store the report text in #seen and return it for repeats (keeping askAfterFatal limited to new reports); delete crash-*.tmp in prune().

### A9-107: Export request is written non-atomically while the game polls for it

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/companion.ts`
- Claim: The companion can read request.json half written, delete it and answer with an empty id that TALIA never matches.
- Evidence: requestExport uses writeFileSync directly; ExportFolder.takeRequest (every 20 ticks) deletes the file on a parse error and returns id "" with what "invalid". The race was not reproduced.
- Rule: the house baseline, Data: writes are atomic (temp file + rename)
- Proposed change: Write request.json through a temp file and rename.

### A9-108: Convention file watcher fails without any log line

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/conventions.ts`
- Claim: If the watch cannot start or later errors, convention edits stop applying and nothing is logged.
- Evidence: conventions.ts watchConvention: the error handler only closes the watcher and the outer catch returns a no-op. fileWatch.ts and issueStore.ts log the same failures.
- Rule: the house logging standard, What to log: 'Every swallowed error at warn'; the project conventions, Logging (always use it)
- Proposed change: Log both paths at warn with the file and the error.

### A9-109: Data-folder move treats an unlistable target as empty

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/dataMove.ts`
- Claim: The catch around the target check also swallows a failed readdirSync, so a folder that exists but cannot be listed passes as empty and a later cancel removes it recursively.
- Evidence: dataMove.ts checkMoveTarget wraps statSync and readdirSync in one empty catch; discardPending() does rmSync(pending.to, { recursive: true }) whenever the incoming marker is there. Needs a folder that allows writing but not listing, which is unusual; not reproduced.
- Rule: the house logging standard, What to log: every swallowed error at warn; expected practice: refuse a destructive path when a safety check cannot run
- Proposed change: Swallow only ENOENT; add a problem and log a warning for any other error.

### A9-111: A jar that fails to read is reported as no longer shipping the file

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/overrides.ts`
- Claim: Overrides.#bytes swallows every error without logging, so a locked or damaged jar turns the override into 'vanished' with nothing in the log.
- Evidence: #bytes() has `catch { return null }`; #row() maps a null to state 'vanished' and #checkOnce publishes the warning 'no longer ships it'.
- Rule: the house logging standard 'What to log': every swallowed error at warn.
- Proposed change: Log the error at warn with archive and entry, and give the row a distinct unreadable state or skip the stale warning.

### A9-112: Override originals and capture files are written without temp and rename

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/overrides.ts`
- Claim: A snapshot cut short by a crash or full disk stays for good, because it is never rewritten once it exists, and the next re-base merges from the truncated base.
- Evidence: Overrides.#snapshot writes &lt;snapshotDir&gt;/&lt;sha256&gt; with writeFileSync and skips existing files; resolve() feeds #snapshotText(record.hash) to mergeText without re-hashing it. recipeCaptures.ts likewise writes the capture .png and .json directly while its ledger uses temp and rename.
- Rule: the house data and schemas standard 'Writes' (atomic).
- Proposed change: Write through a temp file and rename, and verify the snapshot's hash when reading it.

### A9-115: The settings watcher and other catch blocks swallow errors without a log

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/settings.ts`
- Claim: When the settings watcher fails, windows stop picking up each other's settings and nothing is logged.
- Evidence: settings.ts watch(): the watcher error handler closes silently, a failed fs.watch returns a no-op and check() returns on a parse error, none with a log line; the module creates no logger. windows.ts readWindows also skips unreadable records silently.
- Rule: the house logging standard, "What to log": every swallowed error at warn
- Proposed change: Log these at warn with the file path.

### A9-116: Skill folder layout has a hard-coded fallback outside the version table

**Status: fixed 2026-12-28: the skills config version is in the version table** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/skills.ts`
- Claim: With no profile, skills.ts assumes its own folder names instead of taking them from versionTables.
- Evidence: skills.ts #profile() supplies a literal config dir, data folder and language; create() also repeats the literal namespace 'puffish_skills' and config version 3, and #config compares against 3.
- Rule: the project conventions "Code rules": version dialect is never inferred inside a feature
- Proposed change: Refuse when there is no profile and move the namespace and config version into the skills row of versionTables.

### A9-118: A worldgen save that fails midway leaves earlier writes unreported

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/worldgenLibrary.ts`
- Claim: If one file is refused after others were written, save() throws without telling the index about the written files or saving the trimmed drafts.
- Evidence: worldgenLibrary.ts save() writes files one at a time; the throw skips #changed(loaded) (which persists the drafts) and #written(packWrites), although loaded.data and the draft maps were already changed for the finished files.
- Rule: the house error handling standard, "Handling an error"
- Proposed change: Run the bookkeeping for the files already written in a finally block and report which files were and were not saved.

### A9-119: Worker requests and replies cross the thread boundary with no schema

**Status: closed 2026-12-28 by decision: worker thread messages are exempt, and the project rules say so** · Severity low · Effort medium · Risk low

- Where: `app/src/main/workers/entry.ts`
- Claim: Worker task inputs and outputs are trusted by TypeScript casts only, unlike IPC, which validates both directions.
- Evidence: workers/entry.ts casts the task and passes input straight through; workers/pool.ts resolves reply.output as unknown cast to the task return type. Both ends are the same codebase, so the risk is a shape drift that surfaces far from its cause.
- Rule: the house data and schemas standard, Schemas at every boundary: messages from workers
- Proposed change: Either add zod schemas for worker task inputs and outputs in shared, or record in the project rules that same-build worker messages are exempt.

### A9-120: Title bar and update dialog render outside every error boundary

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/App.tsx`
- Claim: A render error in TitleBar or UpdateDialog, which renders downloaded release notes, unmounts the whole React root and leaves a blank window.
- Evidence: App.tsx renders &lt;TitleBar /&gt; and &lt;UpdateDialog /&gt; beside, not inside, the only ViewBoundary; UpdateDialog.tsx renders the parsed remote release notes through renderChildren. appCrash.ts rootCrashOptions.onUncaughtError only reports.
- Rule: the house error handling standard, 'The crash screen': never a blank window
- Proposed change: Wrap each in its own ViewBoundary (the dialog's fallback can be the raw notes and buttons).

### A9-121: Item completion cuts at 200 before ranking, so best matches can be missing

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/editor/packIntel.ts`
- Claim: itemSuggestions stops at the first 200 matches in list order and only then ranks them, so name-substring hits from early namespaces can push out exact path-prefix matches.
- Evidence: packIntel.ts itemSuggestions(): the bare-word branch matches id prefix, path prefix or name substring, breaks at COMPLETION_LIMIT = 200, and the sortText ranking applies only to what was collected. Instances in use hold tens of thousands of items (the recorded performance pass: 48,350).
- Rule: expected practice: rank before truncating
- Proposed change: Collect prefix matches first, then fill the remaining slots with name matches.

### A9-122: Tabs cannot be reached by keyboard and notices are not announced

**Status: fixed 2026-12-27** · Severity low · Effort medium · Risk low

- Where: `app/src/renderer/src/shell/EditorArea.tsx`
- Claim: Editor tabs and terminal tabs are clickable divs with no role or tab stop, and the notice stack has no live region.
- Evidence: EditorArea.tsx .tab and terminal/TerminalPanel.tsx .terminal-tab are divs with onClick and no role, tabIndex or key handler; shell/Notices.tsx .notices has no role or aria-live (only ZoomNotice has role="status"). Ctrl+Tab cycles editor tabs; terminal tabs have no keyboard switch in commands.ts.
- Rule: the house baseline, 'Users, stores and the law': WCAG AA
- Proposed change: Use role=tablist/tab with arrow-key focus, and give the notice stack role=status (alert for errors).

### A9-123: Reduced-motion setting stops only one animation

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/theme.css`
- Claim: Only the quest line sample stops under prefers-reduced-motion; the other animations and transitions keep running.
- Evidence: theme.css declares spin, search-sweep, keybind-flash, quest-related-pulse, reveal-fade, the drop-zone transition and the progress width transition; the single reduced-motion block (line 14439) covers .qt-line-sample. grep for prefers-reduced-motion in app/src finds only that block.
- Rule: the house design system standard, 1. Tokens (Motion: all off under prefers-reduced-motion)
- Proposed change: Add one global reduced-motion block that removes decorative animation and transitions.

### A9-124: Several text colours fall below 4.5:1 contrast

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/theme.css`
- Claim: Warning and info text in the light theme, accent link text in the dark theme and the Update button label are below the required text contrast.
- Evidence: Computed WCAG ratios from the token values: light --warning on --bg 3.12 and on --bg-raised 2.93; light --info on --bg 3.59; dark --accent on --bg 3.64 and on --bg-raised 3.92; dark --update-fg on --update-bg 3.37.
- Rule: the house design system standard, 1. Tokens (contrast at least 4.5:1 for text); the house release must-haves, R (WCAG AA)
- Proposed change: Darken the light warning and info values, add a lighter text-accent value for dark-theme links, and darken the dark update background.

### A9-125: Stylesheet reads three custom properties that are never defined

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/theme.css`
- Claim: --text-muted, --bg-sunken and --font-mono are referenced but never defined, so a switched-off folder is not muted and the preset popout ignores the app's code font.
- Evidence: A script over theme.css and app/src found no definition of any of the three. Line 2492 uses var(--text-muted) with no fallback, so the colour is inherited; lines 9694-9695 fall back to var(--bg) and Consolas instead of --font-code. The defined names are --fg-muted and --font-code.
- Rule: the house design system standard, 1. Tokens
- Proposed change: Use var(--fg-muted), var(--bg) and var(--font-code).

### A9-126: A failed CLI unregister raises no notice

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/AiView.tsx`
- Claim: When removing the registration fails, the only sign is a line in the Output panel, and an empty output is even printed as 'removed'.
- Evidence: unregister() writes result.output || 'removed' whatever result.ok is, and never calls notify or showPanel; register() in the same file does both on failure.
- Rule: the house baseline, Logging is part of done (every failure path reports before showing state); expected practice: a failed action tells the user
- Proposed change: On result.ok false, notify with the first output line, as register() does.

### A9-127: AI settings stay on Loading when the status call fails

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/AiView.tsx`
- Claim: If ai.status fails, the AI settings page shows Loading for good with no error or retry.
- Evidence: refreshAi in app/src/renderer/src/workbench.ts turns a rejected ai.status into null and sets it; AiSettings renders 'Loading…' for null.
- Rule: the house design system standard, 4. Screen rules (loading, empty, error, full)
- Proposed change: Hold a distinct error state and offer Retry.

### A9-128: A failed crash-file listing shows as an empty list

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/CrashView.tsx`
- Claim: When crash.list fails the sidebar says there are no crashes, disconnects or logs.
- Evidence: refreshFiles stores [] on rejection, and the tree then prints the tab's empty text, for example 'None in crash-reports/'; there is no error state or notice.
- Rule: the house design system standard, 4. Screen rules (loading, empty, error, full)
- Proposed change: Keep the error in the store and show it with a retry.

### A9-129: Open entity preview does not refresh after a new export or index build

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/EntityViewer.tsx`
- Claim: An open entity view keeps the old drawing after a companion export or index rebuild, while the picker portraits refresh.
- Evidence: EntityPreview's load effect depends only on item, entity and nbt; EntityPortrait.tsx subscribes to indexStatus and companionStatus and drops its cache when either stamp changes.
- Rule: expected practice: views of exported data reload when the export changes
- Proposed change: Add the index builtAt and export timestamps to the effect's dependencies.

### A9-130: Open on GitHub caches a missing remote for the whole session

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/release/gitUi.tsx`
- Claim: Once repo.info returns no remote or fails, commit menus keep saying the repository has no GitHub remote until the app restarts.
- Evidence: githubRepo stores the promise in the github map by workspace root and maps failure to null; nothing deletes the entry. repoTop, a few lines above, deletes its cache entry when the result is null, and linking a remote in ReleaseSidebar does not clear this map.
- Rule: expected practice: a negative or failed lookup is not cached forever
- Proposed change: Delete the map entry when the result is null, as repoTop does, or clear it on git.changed.

### A9-131: Settings panels stay loading or vanish when a status call fails

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/settings/GithubTab.tsx`
- Claim: A failed github.probe leaves the Account group on 'Reading…' forever, and a failed dataFolder.status hides the data folder section with no message.
- Evidence: GithubTab Account renders 'Reading…' while status is null and ignores the rejection; DataFolderSection ignores the rejection and returns null while status is null. The main process logs the failure (ipc dispatcher), but the screen shows no error state and offers no retry.
- Rule: the house design system standard, 4. Screen rules (loading, empty, error, full)
- Proposed change: Keep an error value in both components and show it with a retry button.

### A9-132: A skill category change during a load is dropped

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/skills/skillStore.ts`
- Claim: loadCategory returns the in-flight request for a key, so a file change that arrives while it runs is never reread.
- Evidence: files.changed calls loadCategory(key) and the running promise is returned with no follow-up, unlike refreshSkills in the same file which sets a dirty flag and reruns. The pending entry also survives a workspace switch, so a late reply calls putCategory into the cleared map of the new pack.
- Rule: expected practice: a coalesced reload reruns once if its input changed while it was running.
- Proposed change: Mark the key dirty and rerun on completion, and ignore replies whose workspace root no longer matches.

### A9-133: Shared schema names are reused for unrelated shapes

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/shared/contentSync.ts`
- Claim: The shared folder exports guideRecipeSchema, upstreamStateSchema and modReportSchema twice each with different meanings.
- Evidence: guideRecipeSchema and type GuideRecipe in contentSync.ts and guideme.ts; upstreamStateSchema and UpstreamState in contentSync.ts and issues.ts; modReportSchema and ModReport in issues.ts and mods.ts (imported by ipc/pack.ts and index.ts).
- Rule: expected practice: one exported name means one shape, so an auto-import cannot pick the wrong one
- Proposed change: Rename the content-sync and issue-tracker variants to names that say what they describe.

### A9-134: Stale comment contradicts the item row tuple under it

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/shared/packIntel.ts`
- Claim: Two comments stack above itemRowSchema and the first one describes three elements where the schema has four.
- Evidence: packIntel.ts lines 23-24 give [id, display name, flags] and then [id, name, flags, why the icon is a placeholder]; the schema is a 4-tuple.
- Rule: the project conventions, Code rules (a comment is one line and earned)
- Proposed change: Delete the first comment line and fold the wire-size reason into the second.

### A9-135: A boundary type is written twice, as a schema and as an interface

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/shared/questThemeFields.ts`
- Claim: QuestThemeDialect is declared by hand next to questThemeDialectSchema instead of being inferred from it.
- Evidence: questThemeFields.ts declares questThemeDialectSchema (variables, builtinIcons, absent) and then an interface with the same three fields; app/src/renderer/src/views/quests/theme/bookScene.ts imports the interface.
- Rule: the house data and schemas standard, Schemas at every boundary (the type is inferred from the schema, not written twice)
- Proposed change: Replace the interface with z.output&lt;typeof questThemeDialectSchema&gt;.

### A9-136: Unit tests assert real wall-clock budgets

**Status: fixed 2026-12-28: the two clock budgets moved to the perf harness** · Severity low · Effort small · Risk low

- Where: `app/test/builderRows.test.ts`
- Claim: Several tests fail on a slow or loaded machine because they assert elapsed real time.
- Evidence: builderRows (100 ms), guideTree line 80 (100 ms), corpus/regionCorpus (1000 ms) and devRuns (under 900 ms, with real timers and processes).
- Rule: the house testing standard, Rules (no test reaches the clock unmocked)
- Proposed change: Move timing budgets to the perf harness, or assert work done (calls, rows visited) instead of elapsed time.

### A9-137: Published tests cite a parity harness that is not published

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/corpus/worldgenGolden.test.ts`
- Claim: Several corpus tests in app/test point readers at the dev workspace parity folder, which does not exist in the published tree.
- Evidence: worldgenCodecLint, worldgenCodecs, worldgenGolden, worldgenLibrary, worldgenPlacement, worldgenRanges and worldgenShapes tests open with a comment naming the dev workspace parity harness.
- Rule: the project conventions "Open source: only app/ is published": app/ reads as stand-alone and citations of sources outside it belong in parity/
- Proposed change: Reword each comment to say the values were probed from the game classes, and keep the harness path in a parity script

### A9-138: Weakened regex hides 'a image' in a tool refusal

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/mcpLive.test.ts`
- Claim: The live_quests refusal reads 'create_object of a image needs x and y.' and the test accepts it through an alternation whose second branch matches any such message.
- Evidence: mcpLive.test.ts:725; source string at app/src/main/mcp/live.ts:1337 interpolates 'of a ${i.kind}'.
- Rule: the house testing standard, do not weaken a test to make it pass.
- Proposed change: Choose the article by kind in live.ts and assert the exact message.

### A9-139: Release tests still read the developer's global git config

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/releaseHarness.ts`
- Claim: The release harness turns off system git config but not global config, so a developer's global hooks path or template settings can change test results.
- Evidence: releaseHarness.ts:12 sets GIT_CONFIG_NOSYSTEM and GIT_TERMINAL_PROMPT only; No failure was seen today.
- Rule: expected practice: tests that run git are isolated from user configuration
- Proposed change: Also set GIT_CONFIG_GLOBAL to an empty file in the temp folder.

### A9-140: Failing to start an external editor raises an unhandled process error

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/tools/externalApps.ts`
- Claim: openInEditorApp spawns the configured program with no error listener, so a path that cannot be executed surfaces as an uncaught exception instead of a message.
- Evidence: No child.on('error') here; tooling.ts 'tools.openIn' logs 'opened in' immediately after. editorAppPath accepts any existing configured file, executable or not.
- Rule: the house error handling standard and the house baseline, Logging: every failure path logs before it shows an error
- Proposed change: Listen for the error event, log the path and reject the IPC call with a readable message.

### A9-141: A compiled Python cache file is committed

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: parity harness (dev only)
- Claim: A compiled Python cache file in the parity harness is tracked because no ignore rule covers __pycache__.
- Evidence: git ls-files parity lists the .pyc; the parity harness's ignore file holds only node_modules/ and out/.
- Rule: expected practice: build outputs are not committed
- Proposed change: Remove it from the index and ignore __pycache__/.

### A9-142: Loading-text checks report PASS whatever happens

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: performance harness (dev only)
- Claim: Two acceptance checks pass a literal true, so they report PASS even when the loading text never appeared.
- Evidence: f32-check.mjs line 41 and f33-check.mjs line 56 call say(true, ...); the only difference on failure is the info string.
- Rule: the house testing standard: do not weaken a test to make it pass
- Proposed change: Report a distinct SKIP when the state was not observed, or slow the read so it can be asserted, and do not count it as passed in the spec status.

### A9-143: Failed MCP calls are summarised as ordinary latencies

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: performance harness (dev only)
- Claim: The harness records isError per tool call but the summary ignores it, so a tool that starts failing fast shows as a speed-up.
- Evidence: a performance check script stores isError and note from the first call only and discards warm-call errors; summarise() takes firstMs and warmMs without looking at them. The committed baseline and after files hold no errored call.
- Rule: expected practice: a benchmark drops or flags failed operations
- Proposed change: Leave errored calls out of the summary and print them as failures.

### A9-146: Index-ready wait gives up after about one second without failing

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/liveIcons.test.ts`
- Claim: readyIntel polls for about 1 s and returns even when the index is not ready, so a slow run fails later on unrelated assertions.
- Evidence: liveIcons.test.ts loops 100 x 10 ms then returns intel; only the first of its five tests asserts state 'ready'. iconStall.test.ts uses 400 and incrementalIndex.test.ts 500 iterations for the same wait, under a 30 s test timeout here.
- Rule: expected practice: a wait helper fails with the state it saw when it times out; a silent return turns a slow machine into a misleading failure.
- Proposed change: Use vi.waitFor(() =&gt; expect(intel.status.state).toBe('ready'), { timeout: 10000 }) in readyIntel.

### A9-147: localeNames test leaves a temp launcher folder behind on every run

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/localeNames.test.ts`
- Claim: The fake launcher folder is created with mkdtempSync at describe time and never removed.
- Evidence: localeNames.test.ts has no rmSync, afterAll or useTempDir; launcher() is called once per run.
- Rule: expected practice: tests clean up what they write, using the shared useTempDir in app/test/helpers.ts; otherwise %TEMP% grows on every run.
- Proposed change: Create the folder with useTempDir() (inside beforeAll) or remove it in afterAll.

### A9-148: live_kubejs reload-problem test depends on the real clock and can fail at midnight

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/mcpKubejs.test.ts`
- Claim: The test compares log times from the real clock against a fixed 00:00:01 'stale' line, so a run at midnight counts the stale line or drops the fresh ones.
- Evidence: live.ts sets since = clockBefore(Date.now(), LOG_SLACK_MS) and liveKubejs.scriptOutput keeps errors where time &gt;= since on HH:MM:SS strings; the test writes '[00:00:01] ... stale' plus lines stamped from new Date() and expects reloadProblemCount 2.
- Rule: the house testing standard, Rules: No test reaches the network or the clock unmocked.
- Proposed change: Freeze the clock with vi.useFakeTimers/vi.setSystemTime at a midday time and derive the stamps from it.

### A9-149: README says every module has an activity bar icon, Mods has none

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/shared/activityBar.ts`
- Claim: app/README.md says each module has its own icon in the activity bar and lists Mods as a module, but the code keeps the mods view out of the activity bar.
- Evidence: app/README.md, 'Modules': 'Each module has its own icon in the activity bar' with a 'Mods' subsection. app/src/shared/activityBar.ts excludes MENU_ONLY_VIEWS, which includes 'mods', from ACTIVITY_VIEWS; the view opens through the view.pack.mods command listed in app/src/renderer/src/shell/menus.ts.
- Rule: expected practice: docs and spec match the code, because contributors build against them
- Proposed change: Change the README sentence to say Mods opens from the menu.

### A9-153: Crash triage folder names bypass versionTables

**Status: closed 2026-12-28 by decision: the rule covers names that differ between versions** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/crashTriage.ts`
- Claim: The project conventions say every folder name comes from versionTables.ts, but crashTriage.ts writes crash-reports, debug and logs itself.
- Evidence: Project conventions, Code rules, 'Version dialect is never inferred inside a feature'. app/src/main/services/crashTriage.ts crashReportsIn, disconnectReportsIn and logsIn join literal folder names; versionTables.ts has a logs entry that they do not use.
- Rule: expected practice: docs and spec match the code, because contributors build against them
- Proposed change: Either move the three folder names into the profile or narrow the convention to values that differ between versions.

### A9-154: Developer trace leaves out six channels the spec says it records

**Status: fixed 2026-12-29: the spec names the six channels the trace leaves out; the edit waits uncommitted for the owner's commit of that file** · Severity low · Effort small · Risk low

- Where: `app/src/shared/ipc.ts`
- Claim: FEATURE_SPEC.md says dev.log records a trace of every IPC call, but the dispatcher skips the channels in UNTRACED_CHANNELS.
- Evidence: FEATURE_SPEC.md, paragraph 'Logging and developer mode'; createDispatcher in app/src/main/ipc/dispatcher.ts does not trace log.write, recovery.stash, recovery.hold, terminal.write, terminal.resize or github.connectToken.
- Rule: expected practice: docs and spec match the code, because contributors build against them
- Proposed change: Change the spec to name the exception.

### A9-157: Docs call the companion client-only but it has a server entry point

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/companion/shared/src/main/java/app/talia/companion/ServerCompanion.java`
- Claim: app/docs/live-testing.md says the companion is client-only, but the jar also has a dedicated-server entry point that opens the live channel.
- Evidence: app/docs/live-testing.md: 'The companion is client-only and never ships with the mod'. ServerCompanion is a @Mod for Dist.DEDICATED_SERVER that starts a LiveChannel with ServerLiveOps.
- Rule: expected practice: docs and spec match the code, because contributors build against them
- Proposed change: Change the doc.

### A9-160: Closing during an analysis logs a failed tag catalogue

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/main/services/packAnalysis.ts`, `workers/pool.ts`
- Claim: Closing the app during an analysis logged that the tag catalogue failed because the worker pool was closed.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Treat the pool-closed error as a cancel and log at debug.

### A9-161: A slot that needs an item in several tags showed the items of every tag

**Status: fixed 2026-12-29; unit tests cover intersection, difference, nesting and a part that cannot be resolved, which keeps the old list** · Severity medium

- Where: `app/src/main/core/recipes/recipeFlow.ts`, `app/src/renderer/src/views/analysis/RecipeGui.tsx`, `views/markdown/GuideParts.tsx`
- Claim: A recipe slot with an intersection ingredient cycled through every part's items, and a slot with a difference ingredient showed the items it leaves out, in the recipe cards, the recipe rows and the guide preview.
- Evidence: Read on 2026-12-29: the recipe reader joined every part into one list, and only the recipe graph read the true intersection. Found during the fix session, not by the audit.
- Proposed change: Work out what a slot shows from the resolved tags: the items in every part for an intersection, the base without the excluded items for a difference, nested ones included.

### A9-162: The companion could not read blocks on a dedicated server

**Status: fixed 2026-12-29; checked on a dedicated server on both versions (status, a command, a registry read, block reads, a chest placed and read back) and with a client joined to it (join, reload refused, a command sent to the server, block reads, a placement refused)** · Severity medium

- Where: `app/companion/shared/src/main/java/app/talia/companion/LiveBlocks.java`
- Claim: On a dedicated server the companion's block read and block region operations failed, because they loaded a class that only exists on a client.
- Evidence: Run on 2026-12-29: the companion was booted on a dedicated server for the first time, on both versions. It loaded and 16 operations passed; the two block reads failed with a class loading error. Found during the fix session, not by the audit.
- Proposed change: Ask whether the game is a server before touching the client-only class.
