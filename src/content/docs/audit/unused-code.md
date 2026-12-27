---
title: "Lens 6: Unused code"
description: "Audit findings on unused code."
sidebar:
  label: "6. Unused code"
  order: 7
---

Unused code. This page lists 41 findings. Every one was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## High severity

### A6-003: Quest dialect cache is never reset when the window switches pack

**Status: fixed 2026-12-26** · also lens 9 · Severity high · Effort small · Risk low

- Where: `app/src/renderer/src/views/quests/QuestEditor.tsx`
- Claim: resetQuestDialect has no caller, so the quest editor keeps the first pack's text dialect after another pack is opened in the same window.
- Evidence: The module variable `dialect` is filled once by useQuestDialect from quests.dialect, which answers from the current profile. A search for resetQuestDialect finds only its definition. adoptWorkspace in workbench.ts resets items, tags, fluids and problems but not this cache, and openWorkspace offers "This window". versionTables.ts gives 1.21.1 clickEvent/hoverEvent/contents and 26.1.2 click_event/hover_event/value, which linkLine writes into quest text. The switch was read from code, not reproduced in the app.
- Rule: Code rules (the project conventions): "Version dialect is never inferred inside a feature"; expected practice: per-pack caches are cleared when the pack changes
- Proposed change: Call resetQuestDialect from adoptWorkspace and closeWorkspace, or key the cache by workspace root.

## Medium severity

### A6-002: The list of guessed version facts is read only by a test

**Status: open; 26.1.2 armour storage is measured since 2026-12-26, the gradle column stays guessed and nothing reads it** · also lens 9 · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/versionTables.ts`
- Claim: No feature reads unmeasuredFacts, so the guessed cells (gradle, and world.armor on 26.1.2) are not shown as guessed.
- Evidence: Only test/corpus/machineFacts.test.ts imports it; the comment above it says features show them as guessed (S6).
- Rule: the project conventions, Code rules: jar-derived facts and guessed facts are displayed differently (S6)
- Proposed change: Either surface the guessed flag where world.armor is used, or measure both cells and delete the list and comment.

## Low severity

### A6-004: JigsawTrace stores a piece box that nothing reads

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/companion/common/src/main/java/app/talia/companion/common/JigsawTrace.java`
- Claim: The piece bounds are allocated on every traced piece and never used.
- Evidence: Cursor.pieceBox is assigned in piece() and declared, with no read anywhere.
- Rule: expected practice: no dead state
- Proposed change: Remove the field and the six bound parameters from piece() and its mixin call.

### A6-005: Companion refusals point at game.resume, which the app never sends

**Status: fixed 2026-12-26** · also lens 9 · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/LiveTime.java`
- Claim: The companion handles game.resume and tells the caller to use it, but no MCP tool or app code sends that operation.
- Evidence: A scan of companion case labels against app/src strings, allowing for the composed computer., creative. and ticks. names, leaves game.resume and game.human. No ts file sends either; game.human is sent only by a performance check script Both versions of LiveOps handle them.
- Rule: expected practice: an error message names an action the reader can actually take
- Proposed change: Either expose resume through an existing live tool, or reword the refusal to the key press that closes the pause screen and drop the unused case.

### A6-006: Shipped companion carries a test hook that makes a JEI category fail

**Status: open, held for Rylex: an acceptance check still uses the hook** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LayoutExport.java`
- Claim: The layout export reads a recipe-layouts.throw file and throws on purpose for the category it names, a path only the test harness uses.
- Evidence: throwIn is read in LayoutExport.start and checked in drawTexts and drawBatch, in both version trees. The only writer found is a performance check script
- Rule: expected practice: test stubs do not ship in the built jar
- Proposed change: Remove the stub from the shipped class, or gate it behind a system property the dev run sets.

### A6-007: Unused two-argument screenshot request in both companion trees

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveShots.java`
- Claim: The LiveShots.request(Path, boolean) overload has no caller.
- Evidence: LiveShots is created in TaliaCompanion and passed only to LiveOps, whose one call is shots.request(new LiveShots.Shot(...)). Same in the 1.21.1 tree.
- Rule: expected practice: unused code is deleted
- Proposed change: Delete the overload in both trees.

### A6-008: chokidar is a runtime dependency that no source file imports

**Status: fixed 2026-12-26; FEATURE_SPEC.md still names the dependency** · Severity low · Effort small · Risk low

- Where: `app/package.json`
- Claim: The chokidar dependency ships with the app although file watching uses node:fs watch.
- Evidence: No import or require of chokidar in any source, test or harness file; services/fileWatch.ts calls watch(root, { recursive: true }). As a production dependency it is packaged; chokidar and readdirp are about 144 KB on disk.
- Rule: expected practice: declared runtime dependencies are only those the app imports, since each one is shipped and must be kept up to date
- Proposed change: Remove chokidar from dependencies.

### A6-009: SYNC_KINDS list is never read

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/contentSync/syncKind.ts`
- Claim: The exported list of sync kinds has no reader; the service imports collapsibleGroups directly.
- Evidence: A word search found only the declaration; services/contentSync.ts imports collapsibleGroups.
- Rule: expected practice: unused code is deleted
- Proposed change: Delete SYNC_KINDS until a second kind exists.

### A6-010: ACQUIRABLE_TAG is unused while the service hard-codes the same tag path

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/generators/professionSchema.ts`
- Claim: The exported tag constant has no importer and the profession planner spells the path out again.
- Evidence: A word search found only the declaration; services/generators.ts builds 'kubejs/data/minecraft/tags/point_of_interest_type/acquirable_job_site.json' as a literal.
- Rule: expected practice: unused code is deleted
- Proposed change: Delete the constant or build tagRel from it.

### A6-011: numberSlots and NumberSlot are never called

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/generators/worldgenSchemas.ts`
- Claim: The exported worldgen number-slot walker has no importer.
- Evidence: A word search found only its own declaration.
- Rule: expected practice: unused code is deleted
- Proposed change: Delete numberSlots and the NumberSlot interface.

### A6-012: loadPackIndex, lintScript and otherFolderOf have no production caller

**Status: fixed 2026-12-26; loadPackIndex stays, three tests and the parity harness use it** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/index/indexStore.ts`
- Claim: Three exported functions are not used by the app: two are reached only from tests or parity, one from nowhere.
- Evidence: A word-boundary search over app/src, app/test, app/tools, perf/ and parity/ finds loadPackIndex only in two tests and a parity script, lintScript (lint/scriptLint.ts) only in a test, and otherFolderOf (library/assetKinds.ts) only at its definition.
- Rule: expected practice: unused code is deleted
- Proposed change: Delete otherFolderOf; move loadPackIndex and lintScript into test helpers or keep them with a stated reason.

### A6-013: packNbtFile is used only by tests and compresses unlike the game

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/nbt/nbtFile.ts`
- Claim: No app code calls packNbtFile, and it uses Node's gzip, which javaDeflate.ts says does not match the game's bytes.
- Evidence: Grep of app/src, app/test, perf and parity finds only nbt.test.ts and packLayers.test.ts as callers.
- Rule: expected practice: dead code is removed, so nobody picks the wrong writer.
- Proposed change: Delete it and build test fixtures with writeNbt plus gzipSync.

### A6-014: Structure rebuild and tag payload writer are used only by tests

**Status: fixed 2026-12-26; the two tests that covered only the removed rebuild went with it** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/nbt/structure.ts`
- Claim: rebuildStructure and writeTagPayload have no production caller.
- Evidence: Both are imported only by app/test/nbtPlain.test.ts; the app flattens structures for viewing and never rebuilds one.
- Rule: expected practice: code nothing calls is deleted, or wired up if it was meant to run, so the next change does not have to reason about it
- Proposed change: Delete them with their tests, or say which editing feature will use rebuildStructure and keep it.

### A6-015: searchText is kept alive only by its tests

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/search/textSearch.ts`
- Claim: The app searches through searchFiles in workers, and the older whole-tree searchText has no caller outside tests.
- Evidence: Matches for searchText: its definition and test/search.test.ts. workers/tasks.ts uses walkWorkspace, searchFiles and searchArchives.
- Rule: expected practice: dead code is deleted, and tests cover the path that runs
- Proposed change: Move the assertions to searchFiles plus walkWorkspace and delete searchText.

### A6-016: VersionProfile.gradle is never read

**Status: open, left 2026-12-26: a version table column** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/versionTables.ts`
- Claim: Both profiles fill a gradle version that no code reads.
- Evidence: Searches for profile.gradle and .gradle found only file-path strings (build.gradle, .gradle folders); the field is also listed as unmeasured.
- Rule: expected practice: a dialect table holds facts that something uses
- Proposed change: Remove the field and its unmeasured entry.

### A6-017: Worldgen keeps functions that only the corpus and unit tests call

**Status: fixed 2026-12-26; three members stay because corpus tests check them against game data** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/worldgen/preview.ts`
- Claim: Several worldgen functions exist only for tests, so tests exercise a path the app does not take.
- Evidence: renderPreview is called by app/test/worldgenPack.test.ts and corpus/worldgenPreview.test.ts; the app uses samplePreview and paintPreview. SurfaceBuilder.chunk (surface.ts) is called only by corpus/worldgenSurface.test.ts, SavedTerrain.status only by corpus/worldgenStages.test.ts, and SimplexNoise.getValue3 only by corpus/worldgenGolden.test.ts. The trailing export { NormalNoise, lerp } in density.ts has no importer.
- Rule: the house testing standard "Rules": logic is tested where it lives
- Proposed change: Move the test conveniences into the tests, or drop them, and delete the unused re-export.

### A6-018: Terrain.columnTop, Terrain.density and SavedTerrain.missing are never called

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/worldgen/terrain.ts`
- Claim: Two Terrain methods, the ColumnTop interface in terrain.ts and the SavedTerrain.missing counter have no caller.
- Evidence: Every columnTop( call is on a SurfaceBuilder or SavedTerrain (placement.ts:480, preview.ts:247, 266, 643, 656, savedTerrain.test.ts:65); .density( appears only as the WorldgenSource method; .missing on a SavedTerrain is never read. terrain.ts's ColumnTop duplicates the name of columnScan.ts ColumnTop with fewer fields.
- Rule: expected practice: unused code is deleted
- Proposed change: Delete Terrain.columnTop, Terrain.density, the ColumnTop interface in terrain.ts, and SavedTerrain's missing getter and #missing field.

### A6-019: runWriteTool and runQuestWriteTool are used only by tests

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/main/mcp/writes.ts`
- Claim: The two exported dispatch wrappers have no caller in the app.
- Evidence: writes.ts runWriteTool and questWrites.ts runQuestWriteTool; callers are app/test/mcpWrites.test.ts and app/test/worldgenEditor.test.ts. The app reaches the runners through dataTools.ts spreading writeRunners and questWriteRunners.
- Rule: expected practice: test helpers live with the tests.
- Proposed change: Move the two wrappers into a test helper.

### A6-020: GuideMe.guideFolderOf is never called

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/guideme.ts`
- Claim: The method has no caller anywhere in the tree.
- Evidence: The name appears once, at its definition in guideme.ts.
- Rule: expected practice: delete code with no caller
- Proposed change: Delete the method.

### A6-021: issues.addReport has a handler and service method that nothing reaches

**Status: open, held for Rylex: removing an IPC channel needs approval** · also lens 8 · Severity low · Effort small · Risk low

- Where: `app/src/main/services/issues.ts`
- Claim: No screen, MCP tool or test calls issues.addReport.
- Evidence: 'issues.addReport' occurs only in shared/ipc/issues.ts and handlers/release.ts, and addReport( only in that handler and the method itself; the MCP issues_report tool goes through recordIssue instead. newReportSchema exists only for this channel.
- Rule: expected practice: code nothing calls is deleted, or wired up if it was meant to run, so the next change does not have to reason about it
- Proposed change: Delete the channel, handler, schema and method, or give the Issues view the action that was meant to use it.

### A6-022: Class members that nothing calls

**Status: fixed 2026-12-26; HeldKeys.releaseAll in the companion was left** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/packIntel.ts`
- Claim: Three TypeScript members and one companion method have no caller at all.
- Evidence: PackIntel's iconQuietMs setter, the loot workbench's variantInfo (core/loot/lootOdds.ts), GaussianSource.resetGaussian (core/worldgen/random.ts, protected, no subclass calls it) and HeldKeys.releaseAll (companion/common). Each name occurs only at its declaration. guideFolderOf is filed separately.
- Rule: expected practice: code nothing calls is deleted, or wired up if it was meant to run, so the next change does not have to reason about it
- Proposed change: Delete the four members.

### A6-023: Unused exported type WorldgenDraftKind

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/worldgenLibrary.ts`
- Claim: WorldgenDraftKind is exported and nothing imports it.
- Evidence: A word search over app/src, app/test, perf and parity finds the name only on its declaration line.
- Rule: expected practice: unused exports are removed
- Proposed change: Delete the alias.

### A6-024: App.tsx imports chime and dismissKeyedNotice without using them

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/App.tsx`
- Claim: Two imports in App.tsx are never used, and dismissKeyedNotice then has no caller at all.
- Evidence: Each name occurs once in App.tsx (its import line). A search for dismissKeyedNotice across app/src, app/test, perf and parity finds only its definition in api.ts and that import; chime is used by terminal/TerminalPanel.tsx.
- Rule: expected practice: no unused imports or exports
- Proposed change: Drop both imports and delete dismissKeyedNotice, or call it where the MCP changes notice should be withdrawn.

### A6-025: activeResourcePath has no caller

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/editor/packIntel.ts`
- Claim: The exported activeResourcePath is never imported or referenced.
- Evidence: Word search for activeResourcePath across app/src, app/test, perf and parity finds only its definition.
- Rule: expected practice: delete dead code
- Proposed change: Delete the function.

### A6-026: Dead selectors in the stylesheet

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/theme.css`
- Claim: Three rules in theme.css can never match anything.
- Evidence: .rt-section-head (line 6440) and .cmd-naming (line 8480) appear in no source file; a script compared all 1588 class names in theme.css with string literals and template prefixes. .sk-finding[onclick] (line 12471) matches an onclick attribute, which React never writes to the DOM; the .sk-findings-panel .sk-finding half of the same rule is the one that works.
- Rule: expected practice: unused code is deleted
- Proposed change: Delete .rt-section-head, .cmd-naming and the .sk-finding[onclick] selector.

### A6-027: Pre-merge builder sidebars are still in the tree

**Status: open, held for Rylex: saved sidebar tabs can still open the three old views** · also lens 8 · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/commands/CommandsSidebar.tsx`
- Claim: The old Commands, Generators and Trial Spawners sidebar components remain although the merged sidebar replaced them; only a previously saved sidebar editor tab can still show them.
- Evidence: shell/Sidebar.tsx maps them in VIEWS; activityBar.ts hides 'spawners', 'generators', 'commands' from the bar and migrates the saved sidebar view to 'builders'; view.commands and view.generators call showBuilderTab. docs/builders/spec/decisions.md D8 records that they stayed in code. GeneratorsSidebar.tsx also holds the drafts store and newDraftId that live code imports.
- Rule: expected practice: replaced UI is deleted once its saved state is migrated
- Proposed change: Migrate sidebar editor-tab targets to builders too, delete the three components, and move drafts, newDraftId and openGenerator into a generator store module.

### A6-028: showGuideTab and the GUIDE_TAG_SCHEMA re-export have no users

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/markdown/GuideSidebar.tsx`
- Claim: Two exports in the GuideMe views are never imported.
- Evidence: A search for both names over ts, tsx, mjs, py and css files in the repo found only their definitions (GuideSidebar.tsx and the last line of GuideParts.tsx).
- Rule: expected practice: unused code is deleted.
- Proposed change: Delete both.

### A6-029: Unused showFiles preference in the reward table store

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/quests/rewardStage.ts`
- Claim: tablePrefs carries a showFiles field that nothing reads or sets.
- Evidence: The only two matches for showFiles are its type and its default in rewardStage.ts.
- Rule: expected practice: dead state is deleted
- Proposed change: Remove the field.

### A6-030: Four exported helpers have no caller

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/skills/skillEdits.ts`
- Claim: setLang, questChain, texturePath and valueAt are exported from their modules and never called.
- Evidence: setLang (views/skills/skillEdits.ts), questChain (views/quests/questTheme.ts), texturePath (views/quests/questTextures.tsx, its callers use texturePaths) and valueAt (shared/generators.ts, workbench.ts has its own). Other hits for these words are different symbols in other modules; none imports these.
- Rule: expected practice: code nothing calls is deleted, or wired up if it was meant to run, so the next change does not have to reason about it
- Proposed change: Delete the four functions.

### A6-031: headingSlug and strayChild have no callers

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/shared/guideAddons.ts`
- Claim: Two exported guide helpers are referenced nowhere.
- Evidence: Word search for each name finds only its declaration.
- Rule: expected practice: dead code is deleted
- Proposed change: Delete both functions.

### A6-032: TAG_ATTRIBUTE_HINTS has no readers

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/shared/guideTheme.ts`
- Claim: The exported attribute hint list is never imported.
- Evidence: Word search finds only its declaration.
- Rule: expected practice: dead code is deleted
- Proposed change: Delete the constant.

### A6-033: git.stage and git.unstage IPC channels have handlers and no caller

**Status: open, held for Rylex: removing two IPC channels needs approval** · Severity low · Effort small · Risk low

- Where: `app/src/shared/ipc/git.ts`
- Claim: The two staging channels are declared and handled, but nothing in the renderer invokes them.
- Evidence: A script checked all 425 IPC channel names as quoted strings: 'git.stage' and 'git.unstage' occur only in shared/ipc/git.ts and main/ipc/handlers/release.ts. ReleaseTools.stage and unstage are otherwise called only by app/test/releaseTools.test.ts. The only template-built channel name in the app is history.${direction} in undo.ts.
- Rule: expected practice: code nothing calls is deleted, or wired up if it was meant to run, so the next change does not have to reason about it
- Proposed change: Remove the two channels, their handlers and the two ReleaseTools methods with their tests, or add the staging control they were meant for.

### A6-034: Hundreds of symbols are exported that no other file imports

**Status: open; one unused component removed 2026-12-26, the rest needs a lint tool chosen by Rylex** · Severity low · Effort medium · Risk low

- Where: `app/src/shared/issues.ts`
- Claim: Needless exports hide unused code from the compiler and make every module look like public surface.
- Evidence: An import graph over app/src found 567 exported values in 229 files, and 456 types, that are used only inside their own file (for example turnAiOn, turnAiOff and isTextTarget in the renderer). The script reads source with regular expressions, so the totals are approximate.
- Rule: expected practice: a symbol is exported only when another module uses it
- Proposed change: Add an unused-export check to the lint step and drop the export keyword where nothing imports the symbol.

### A6-035: Four shared exports have no user at all

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: `app/src/shared/nbt.ts`
- Claim: VALUE_TAGS, wireCompoundSchema, TINTS and SKILL_STATES are exported and never referenced, not even inside their own files.
- Evidence: A word search for each name finds only its declaration: VALUE_TAGS and wireCompoundSchema in nbt.ts, TINTS in structure.ts, SKILL_STATES in skillModel.ts. SKILL_STATES also repeats the list in LINE_STATES in the same file.
- Rule: expected practice: unused code is deleted so it cannot drift or mislead
- Proposed change: Delete the four exports.

### A6-036: A declared path setting is read by nothing

**Status: open, left 2026-12-26: a key in users' settings files** · also lens 8 · Severity low · Effort small · Risk low

- Where: `app/src/shared/settings.ts`
- Claim: The settings schema still declares a legacy path key, but no feature reads it and Settings shows no field for it.
- Evidence: The only hits outside the schema line are app/test/settings.test.ts lines 28 and 30, which write it and read it back. F13's Mod Library replaced the folder it pointed at.
- Rule: expected practice: a setting that nothing reads is removed, since a user who fills it in sees no effect.
- Proposed change: Delete the key from pathSettingsSchema and use another key in the round-trip test; the loose object keeps any value already in a user's file.

### A6-037: Test-only helpers sit in production modules

**Status: fixed 2026-12-26; REGISTRY_PROBES in the main process was left** · Severity low · Effort small · Risk low

- Where: `app/src/shared/skillExpr.ts`
- Claim: evaluate and REGISTRY_PROBES are exported from shipped modules for tests alone.
- Evidence: evaluate (shared/skillExpr.ts) is imported only by app/test/skills.test.ts, while the app calls parseExpr and evalExpr. REGISTRY_PROBES (core/versionRegistries.ts) is read only by app/test/generators.test.ts.
- Rule: expected practice: code nothing calls is deleted, or wired up if it was meant to run, so the next change does not have to reason about it
- Proposed change: Move both into the tests that use them.

### A6-038: 32 exported types are referenced nowhere

**Status: fixed 2026-12-26; 17 unused shared types removed, three are still used by the main process** · Severity low · Effort small · Risk low

- Where: `app/src/shared/themes.ts`
- Claim: A set of exported type aliases and interfaces is never used, not even by the file that declares them.
- Evidence: SampledOffer (core/generators/tradeSamples.ts), TagType (core/nbt/tags.ts), LeaseHolder (services/gameLease.ts), and in shared: RecipeLayoutSlot, RendererCrash, PresetPlaces, CommandToken, GuidePart, SearchQuery, TradingLooks, GuideLooks, ModReport, ThreadComment, McpCoreToolName, ThemeBase, TokenRule, EditorTabState, WorldgenClimateList. Each occurs once in its declaring file and is imported by no file. A later scan found 32 in app/src (28 in shared); the names above are 18 of them.
- Rule: expected practice: code nothing calls is deleted, or wired up if it was meant to run, so the next change does not have to reason about it
- Proposed change: Delete the unused type declarations.

### A6-039: Builder stores test is gated on a variable nothing sets

**Status: fixed 2026-12-26; the test now runs by default on synthetic stores** · Severity low · Effort small · Risk low

- Where: `app/test/builderStores.test.ts`
- Claim: The test runs only when TALIA_BUILDER_SESSIONS is set by hand, and no script or config sets it.
- Evidence: A repo search (node_modules excluded) finds the name only in this file and docs/builders/spec/session-log.md; it was a one-off step 0 proof.
- Rule: expected practice: a test that never runs is removed or wired into a run
- Proposed change: Delete it, or rewrite it against a synthetic store so it runs by default.

### A6-041: Generated schema files are only a test snapshot

**Status: open, held for Rylex: moving a schema file under test** · Severity low · Effort small · Risk low

- Where: `app/test/schemaFiles.test.ts`
- Claim: The committed schemas/&lt;profile&gt;/*.json files are never loaded by the app or packaged; only the snapshot test writes and compares them.
- Evidence: Only schemas/worldgen/tuning.json is imported (core/worldgen/tuning.ts); electron-builder.yml does not package schemas/; the files repeat per profile (the worldgen ones are about 9,700 lines each). README presents the folder as generator schemas per version.
- Rule: expected practice: a published tree holds no unused generated data
- Proposed change: Keep them as snapshots under test/ and say so, or drop them if the diff review is not used.

### A6-042: A private extension IPC channel is handled but never invoked

**Status: open, held for Rylex: removing an IPC channel needs approval** · Severity low · Effort small · Risk low

- Where: private extension folder
- Claim: One status channel of the private extension folder has a handler and no caller.
- Evidence: A search for the channel name finds only its declaration and its handler.
- Rule: expected practice: code nothing calls is deleted, or wired up if it was meant to run, so the next change does not have to reason about it
- Proposed change: Drop the channel and handler, or read it from the extension renderer.

### A6-043: Dead helpers in parity and perf scripts

**Status: fixed 2026-12-26** · Severity low · Effort small · Risk low

- Where: parity harness (dev only)
- Claim: norm_version in mod_library.py, setStub in f42-check.mjs and the probeFile cleanup branch in f30-cfg.mjs are never used.
- Evidence: git grep over perf, parity: norm_version and setStub appear only at their definitions; in f30-cfg.mjs probeFile is declared null at line 13 and only read at line 63, so that cleanup can never run.
- Rule: expected practice: no dead code
- Proposed change: Delete the three.
