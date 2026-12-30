---
title: "Lens 7: Uniformity across modules"
description: "Audit findings on design choices that are not uniform across modules."
sidebar:
  label: "7. Uniformity across modules"
  order: 8
---

Design choices that are not uniform across modules. This page lists 43 findings, 4 of them added during the fix session. Every finding from the audit itself was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## High severity

### A7-001: Switching tabs throws away typed replies, diagnoses and image forms

**Status: fixed 2026-12-26** · Severity high · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/issues/IssueView.tsx`
- Claim: Issue and imagery tabs keep typed text only in component state, so it is lost as soon as another tab is shown, while preset and theme tabs keep their drafts.
- Evidence: shell/EditorArea.tsx renders TOOL_CONTENT only for the active tab (issue and imagery are keyed by target), so leaving a tab unmounts it. IssueView holds the reply body, status note, queue note, outcome summary, Diagnosis fields and Report fields in useState; ImageryView holds the whole text, block, logo and chroma form the same way. Report is also remounted by key={JSON.stringify(row.report)} and QueueBlock by key={JSON.stringify(row.queued)}, so a sync that changes those objects resets half-typed fields without a tab switch. presetActions.ts keeps drafts in the presetEdits store and ThemeView edits a Monaco model, both of which survive.
- Rule: the house error handling standard, "Preserving unsaved work" (edited text is kept and can be restored); expected practice: typed text survives a tab switch.
- Proposed change: Move these drafts into a per-target store like presetEdits (mark the tab as edited while one exists), and merge synced report and queue values into untouched fields instead of remounting by key.
- Follow: markdown presets (presetEdits store)

### A7-002: Switching tabs silently drops unsaved shop and economy settings edits

**Status: fixed 2026-12-26** · also lens 9 · Severity high · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/trading/ShopView.tsx`
- Claim: Unsaved edits in a shop tab or the Economy settings tab are lost when the user switches to another tab and back, and the dirty mark is cleared without a prompt.
- Evidence: ShopView.tsx keeps offers, head and world in component useState, and EconomySettingsView.tsx keeps values the same way. shell/EditorArea.tsx GroupView renders only TOOL_CONTENT for the active tab (ShopView keyed by target), so another tab unmounts the editor. On return the mount effect calls load(), adopt() replaces the edits with the file, and the dirty effect calls patchStatus(uri, {dirty:false}) because isDirty(uri) no longer matches. Neither file uses useKept or another store for the edits. Read from the code; not reproduced in a running app.
- Rule: the house error handling standard, Preserving unsaved work; expected practice: an editor tab keeps its unsaved edits while the tab is open.
- Proposed change: Hold each open editor document (loaded doc plus edits) in a store keyed by resource URI, dropped by the doc handler close(), and have both views read from it; add a test that edits, switches tab and returns.

## Medium severity

### A7-003: Loot odds skip composite entries that the roller expands

**Status: fixed 2026-12-28: odds follow the chest roller for grouped entries; parity checks 57 tables against the Python reference and 31 against the roller** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/loot/lootOdds.ts`
- Claim: The odds model treats alternatives, group and sequence entries as unresolved with zero chance, while the chest roller beside it expands them.
- Evidence: lootRoll.ts COMPOSITE_ENTRIES and LootRoller.#expand walk children (and handle any_of conditions); lootOdds.ts reachableVariants, entryHitChance and expectedDropCount only handle item and loot_table, so items inside a composite are missing from odds and expected count. The report marks such rows inexact. The source tool has the same gap (no composite handling found).
- Rule: expected practice: the odds and the seeded roll shown side by side model the same table
- Proposed change: Enumerate composite children in the odds model with the same selection rules as the roller, including any_of.
- Follow: loot/lootRoll.ts

### A7-004: Some stores validate and version their files, others cast parsed JSON

**Status: fixed 2026-12-27; the files carry no version field** · Severity medium · Effort medium · Risk low

- Where: `app/src/main/services/commandLibrary.ts`
- Claim: Files read from disk are zod-checked and versioned in some services and taken on trust with a type cast in others.
- Evidence: zod on read: editHistory.ts (version 1), issueStore.ts (version 1), gameLease.ts, companion.ts manifest, dataMove.ts. Cast only, no version: command-drafts.json and command-recent.json (commandLibrary.ts), generator-drafts.json (generators.ts), spawner drafts (spawnerStudio.ts), devruns/running.json and windows.json (devClients.ts), the companion entity index and meshes (entityViews.ts).
- Rule: the house data and schemas standard, Schemas at every boundary and Saved data is versioned; the project conventions, Code rules
- Proposed change: Give each of these a zod schema, and a version where TALIA owns the file, parsed through one readJson(file, schema) helper.
- Follow: editHistory.ts and guidePresets.ts

### A7-005: Ignore lists are overwritten when the file on disk cannot be parsed

**Status: fixed 2026-12-26** · also lens 9 · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/problemIgnores.ts`
- Claim: Hiding a problem or ignoring a recipe conflict type while the pack's list file is unparseable writes a new file holding only that change, which drops every earlier entry.
- Evidence: ProblemIgnores.#read() returns noProblemIgnores() when parseProblemIgnores throws, and change() writes withProblemIgnore(that, change) over the file. PackAnalysis.#ignoredConflictTypes() likewise returns an empty set on a parse error and setConflictTypeIgnored() writes it back. A merge conflict marker in either pack file is enough to trigger it. Keybinds.ignore() and Overrides.#saveRecords() refuse in the same case. Whether the file history offers an undo afterwards was not checked in the UI.
- Rule: the house data and schemas standard, 'Saved data is versioned' (a file the app cannot read is never rewritten); expected practice: all pack list files refuse the write the same way.
- Proposed change: In both write paths, read with a variant that distinguishes missing from unreadable and refuse the write with a message naming the file.
- Follow: services/keybinds.ts and services/overrides.ts

### A7-006: Some activity-bar modules have no palette command or menu entry

**Status: fixed 2026-12-26** · also lens 8 · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/activity.ts`
- Claim: Skills, Overrides, Content Sync, Mod Library and the Trial Spawners tab cannot be opened from the command palette or the menus, so an unpinned one is reachable only by re-pinning it.
- Evidence: activity.ts VIEW_LOOKS gives skills, overrides, sync and library no command. A search of app/src found no view.skills, view.overrides, view.sync, view.library or view.spawners id; commands.ts registers view.generators and view.commands for the other two builder tabs, and shell/menus.ts View menu lists none of the five. The bar's right-click menu and Settings can re-pin them.
- Rule: FEATURE_SPEC.md section 6, Activity bar: 'Every icon is also a palette command' and 'Unpinned features stay reachable from the palette and the menus'.
- Proposed change: Register a show command for each missing view and builder tab, list them in the View menu, and add a test that every activity view has a command.
- Follow: Quests (view.quests, listed in the View menu)

### A7-007: No size, spacing, radius or motion tokens; colours hard-coded in rules

**Status: fixed 2026-12-28 for radius and spacing; motion stays literal because no duration or easing repeats** · also lens 9 · Severity medium · Effort large · Risk medium

- Where: `app/src/renderer/src/theme.css`
- Claim: Only colours, two font families and z-levels are tokens, so type sizes, radii, spacing, durations and many colours are written out rule by rule.
- Evidence: Counted in theme.css: font-size uses 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 26 and 30 px as literals (109 at 14px, 107 at 13px); border-radius uses 2, 3, 4, 5, 6, 8, 9, 10 and 999px literals; 124 lines after the token block hold a literal hex or rgb colour (some are intentional game colours).
- Rule: the house design system standard, 1. Tokens
- Proposed change: Add text, radius, space and motion tokens to :root, map the existing literals onto a short scale, and name the repeated game colours as --mc-* tokens.

### A7-008: Sidebar and list rows cannot be operated from the keyboard

**Status: fixed 2026-12-28** · also lens 9 · Severity medium · Effort large · Risk medium

- Where: `app/src/renderer/src/views/ModsView.tsx`
- Claim: Rows in most sidebars and lists are plain divs with only mouse handlers, and Explorer's focusable rows open nothing on Enter or arrow keys.
- Evidence: Checked: ModsView, PackItemsView, StructuresView, TagsView, WorldsView, LootSidebar, RecipesView, BuildersSidebar, CommandsSidebar, GeneratorsSidebar, FolderView and Problems rows are div onClick without tabIndex or role. A search for tabIndex={0} in renderer/src finds Explorer.tsx as the only tree sidebar, and its onKeyDown handles F2 only.
- Rule: the house release must-haves, R13 (everything works by keyboard with a visible focus)
- Proposed change: Add one shared tree row component with role, tabIndex, Enter/Space activation and arrow-key movement and use it in every sidebar.

### A7-009: Each module clears pack state its own way; typed commands cross packs

**Status: fixed 2026-12-27** · Severity medium · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/commands/commandStore.ts`
- Claim: There is no renderer-wide pack-switch reset, so each module store subscribes to the workspace itself or does not, and the command lines a user typed stay in memory when another pack is opened.
- Evidence: workbench.ts adoptWorkspace and closeWorkspace reset only workbench stores. Of the view files that hold module-level stores or maps, keybindStore, libraryState, questStore, skillStore, lootStage and others call workspace.subscribe, while commandStore.ts, spawnerStore.ts, BuildersSidebar.tsx, GeneratorsSidebar.tsx and SkillBoard.tsx (views, plays maps) do not. commandLines is written at commandStore.ts and CommandView.tsx and removed only when a draft is discarded; it is keyed by command target (the root name), and CommandView reads it as the edited line, so the same command in the next pack shows the previous pack's line. kept.tsx is never cleared either. Read from code, not run.
- Rule: expected practice: per-pack state is dropped on a pack switch by one shared mechanism
- Proposed change: Add a createPackStore helper (or one onPackChanged registry called from adoptWorkspace and closeWorkspace) and use it for every per-pack store, commandLines and the draft and preset lists first.
- Follow: keybindStore.ts

### A7-010: Some views show UTC timestamps as if they were local time

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/issues/IssueView.tsx`
- Claim: Issue, sync and library build times are cut out of the ISO string, so they show UTC without saying so, while other views show local time.
- Evidence: slice(0, 16).replace("T", " ") in IssueView.tsx, IssuesSidebar.tsx (Synced ...), LibrarySidebar.tsx (built ...) and settings/GithubTab.tsx; RegionView.tsx and keybindParts.tsx use toLocaleString().
- Rule: expected practice: times shown to the user are local; logs are UTC (the house logging standard).
- Proposed change: Add one formatTime helper using local time and use it everywhere a stored ISO time is shown.
- Follow: nbt region and keybinds (local time)

### A7-011: Several views let an older IPC reply overwrite a newer one

**Status: fixed 2026-12-28** · also lens 9 · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/library/LibrarySearchView.tsx`
- Claim: Library search, library assets and port check apply replies without checking that the request is still current, so a slow earlier reply replaces the answer for what is now selected. Override compare has no check either, but its view is keyed by tab, so a stale reply cannot replace another file's answer.
- Evidence: No live flag or sequence check in LibrarySearchView AssetSearch and ClassSearch, LibraryModView Assets (library.search per asset kind), PortView run (quests.portCheck per source), OverrideViews CompareView, PlanView and ThreeWay. GuidesTab, ThemesTab, PresetView, ModelViewer and StructureView guard the same pattern with a live or cancelled flag.
- Rule: expected practice: a view shows the reply for its current inputs only; here a stale list is wrong output.
- Proposed change: Add one shared useInvoke hook (channel, input) that drops stale replies and returns loading, error and value, and use it in these views.
- Follow: markdown (live flag in the effect)

### A7-012: Quest board and NBT menus can open off screen and cannot scroll

**Status: fixed 2026-12-27** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/quests/QuestBoard.tsx`
- Claim: These menus are hand-built at the pointer position without the viewport clamping the shared ContextMenu has.
- Evidence: QuestBoard BoardMenu and NbtTree place .context-menu at clientX/clientY; shell/ContextMenu.tsx measures itself and clamps. theme.css gives .context-menu no max-height or overflow, so "Move to chapter", which lists every chapter inline, runs past the window in a large book.
- Rule: the house design system standard, "2. Shared components": extend the shared component instead of one-off markup.
- Proposed change: Use shell/ContextMenu (add submenu support) and give .context-menu a max-height with overflow auto.
- Follow: shell/ContextMenu

### A7-013: Quest views infer the version dialect from the profile string

**Status: fixed 2026-12-26; the quest editor reads quests.perLineDependencies from the version table** · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/quests/QuestEditor.tsx`
- Claim: The quest editor and reward builder compare the profile with '26.1.2' instead of reading the dialect from versionTables.
- Evidence: QuestEditor.tsx does it twice (per-line dependency visibility) and RewardBuilder.tsx once (snbt or json5 fallback), while the same file already asks main for a QuestDialect and questFields.ts carries per-field 'only' lists.
- Rule: the project conventions, Code rules: 'Version dialect is never inferred inside a feature'
- Proposed change: Add the per-line dependency flag to the quest dialect in versionTables.ts and return it with quests.dialect; take the format from the same answer.
- Follow: the QuestDialect route (versionTables.ts through quests.dialect)

### A7-014: Spawner draft edits made just before a tab switch are not saved

**Status: fixed 2026-12-26** · also lens 9 · Severity medium · Effort small · Risk low

- Where: `app/src/renderer/src/views/spawners/SpawnerView.tsx`
- Claim: The spawner draft is saved on an 800 ms timer that unmount cancels without flushing, so the last edits are lost when the tab is switched or closed within that time.
- Evidence: The autosave effect only clears its timer in cleanup; the view is unmounted whenever its tab is not active and reloads the spawner from spawners.drafts. WorldgenFileView.tsx and WorldgenEditor.tsx flush their pending drafts on unmount.
- Rule: the house error handling standard, Preserving unsaved work.
- Proposed change: Flush the pending draft in an unmount effect, as WorldgenFileView does.

### A7-015: Some modules show read-only up front, others only when a save is refused

**Status: fixed 2026-12-28: one hook and one banner in every editor** · Severity medium · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/trading/ShopView.tsx`
- Claim: Modules learn that a write is not allowed in four different ways, and some editors give no sign before the save.
- Evidence: Shops asks shops.blocked and reads tree.readOnly; Keybinds, Skills, Economy settings read a readOnly field in their state; Quest theme and Release read workspace.readOnly; Generators and Worldgen show a "blocked" reason from the plan. A search for readOnly, writable or blocked in views/quests outside theme/ finds no workspace read-only check in QuestEditor, QuestBoard or the reward table view, and LootView has none; their writes are refused in the main process by FileService.
- Rule: the house design system standard section 4: screens design their states; expected practice: an editor that cannot save says so before the user edits
- Proposed change: Add one useWriteBlock(path) hook backed by FileService.writeBlockFor, show the same banner from it in every editor and disable Save with its reason.
- Follow: Trading Shops (a reason from main, shown before editing)

### A7-016: GuideMe Themes tab opens as "This sidebar view no longer exists"

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/shared/activityBar.ts`
- Claim: The GuideMe sidebar declares a Themes tab that the shared tab table does not list, so opening that tab in the editor builds the target guides:themes, which parseSidebarTarget rejects.
- Evidence: views/markdown/GuideSidebar.tsx TABS has guides, presets, themes and stamps data-sidebar-tab on each. SIDEBAR_TAB_TITLES.guides in shared/activityBar.ts has only guides and presets. shell/SidebarMenu.tsx menuItems "Move to Editor" calls openSidebarInEditor(view, tab) with the right-clicked tab, and shell/Sidebar.tsx SidebarTabView shows "This sidebar view no longer exists." when parseSidebarTarget returns null. The "Open Themes in Editor" items are also missing because tabTitle is null. Read from code, not run.
- Rule: expected practice: one declaration of a module's tabs, so a new tab cannot be half registered
- Proposed change: Add themes to SIDEBAR_TAB_TITLES.guides, then have every sidebar build its TABS ids and labels from that table (labels also differ today: "Spawners" against "Trial Spawners", "Sets" against "Structure Sets"), with a test that every tab id parses.
- Follow: SIDEBAR_TAB_TITLES as the single source

### A7-040: Discard in the worldgen and loot editors has no Undo

**Status: fixed 2026-12-28: discarding worldgen edits offers Undo, through a restore call in the main process** · Severity medium

- Where: `app/src/renderer/src/views/worldgen/WorldgenEditor.tsx`, `views/analysis/LootView.tsx`
- Claim: Discard in the worldgen editor and Discard all in the loot editor threw work away with no Undo.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Offer Undo as the other draft editors do.

## Low severity

### A7-017: Some live ops skip the multiplayer explanation when no server exists

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/LiveKubejs.java`
- Claim: On a multiplayer server these ops say no singleplayer world is open instead of the explanation the other ops give.
- Evidence: LiveKubejs, LiveOps (two places) and LiveReload return Live.NO_WORLD; Live.onServer, LiveAssistant and requireServer use Live.noWorld(), which returns ON_MULTIPLAYER when connected. Checked by searching the companion for Live.NO_WORLD.
- Rule: expected practice: one error message for one condition
- Proposed change: Use Live.noWorld() everywhere and make NO_WORLD private.
- Follow: Live.noWorld()

### A7-018: Companion live handlers refuse in two different styles

**Status: fixed 2026-12-28: one refusal path in both trees, replies unchanged, checked in game on both versions** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/LiveQuestEdits.java`
- Claim: Some live handlers return a failure object and others throw Live.Refusal, often both in one file, and handler lifetimes differ.
- Evidence: Counted in neoforge-1.21.1: LiveQuestEdits has 18 failure returns and 20 Refusal sites, LiveScreens 1 and 44, LiveKubejs 6 and 0, LiveOps 8 and 0, LiveAe2Crafting 0 and 16. LiveDrive creates new LiveMachines() per machine request while other handlers are static.
- Rule: expected practice: one way to refuse a request, so every refusal is logged and worded the same
- Proposed change: Throw Live.Refusal everywhere and turn it into the reply and the log line in LiveChannel.
- Follow: Live.Refusal

### A7-019: Only Quest Review is translatable; the rest of the companion hardcodes English

**Status: fixed 2026-12-28: 160 lang keys, checked in game on both versions** · Severity low · Effort medium · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/TaliaCommands.java`
- Claim: In-game text comes from the lang file in the review package and from string literals everywhere else.
- Evidence: assets/talia_companion/lang/en_us.json holds only key binding names and talia_companion.review.* entries; RecipeBuilder.tell, FlashScreen.lines, IconCapture and LayoutExport screen text use Component.literal.
- Rule: expected practice: one way of producing player-facing text in a mod
- Proposed change: Move player-facing literals to lang keys, or record that the companion is English only and keep the lang file to what the game requires.
- Follow: review/

### A7-020: The companion logs under two naming schemes

**Status: fixed 2026-12-27; compiled, not run in a game** · Severity low · Effort small · Risk low

- Where: `app/companion/shared/src/main/java/app/talia/companion/Exporter.java`
- Claim: Some classes log as talia_companion and others under their class name, so filtering the game log for one name misses part of the companion.
- Evidence: Exporter, RecipeExport, GuideCheckCommand, MeshBuffers and review/ReviewFiles use LogUtils.getLogger(); the Live* classes use LoggerFactory.getLogger("talia_companion").
- Rule: the house logging standard, Scopes (one short scope per area, listed per app)
- Proposed change: Give the companion one shared logger factory with the talia_companion prefix and an optional area suffix.
- Follow: The talia_companion name used by the live handlers

### A7-021: Shipped rule files are validated in one module and cast in others

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/lint/scriptLint.ts`
- Claim: The KubeJS diagnostics are parsed with a zod schema, while the quest, GuideMe and texture rule files are used through casts, the texture one inside the renderer.
- Evidence: scriptLint.ts ruleFileSchema.parse; guideChecks.ts (shippedStyle.rules as StyleRule[]); questChecks.ts (shippedStyle as { rules: ShippedRule[] }); renderer/src/views/textureChecks.ts imports rules/textures/standards.json directly. Only quest rules have a per-pack override file.
- Rule: the house data and schemas standard: validate data at the boundary; the project conventions "Code rules"
- Proposed change: Give each rule file a schema and one loader, parsed the way scriptLint does it, so a later user override is checked too.
- Follow: scriptLint.ts

### A7-022: Loot catalogue reads kubejs/data even without the KubeJS mod

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/loot/lootCatalog.ts`
- Claim: The index leaves kubejs/ out when KubeJS is not installed, but the loot catalogue lists and overrides from it anyway.
- Evidence: indexPack skips the kubejs root unless mods has kubejs; collectLootTables walks every plan.packRoots entry, and services/packAnalysis.ts passes the plan through unfiltered.
- Rule: expected practice: modules agree on which pack folders the game loads
- Proposed change: Filter pack roots once, in the plan or a shared helper, and use it in both.
- Follow: index/packIndex.ts

### A7-023: One mod is hard-coded in a general quest check while other rules are data

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/quests/questChecks.ts`
- Claim: The unknown-item quest check exempts one mod's ids from a constant in code, although quest rules are otherwise read from rules/quests/style.json.
- Evidence: questChecks.ts imports rules/quests/style.json for its rules and declares UNINDEXED_ITEM_PREFIXES beside checkStack; it is the only use.
- Rule: the project conventions "Porting from the Python tools": quest checks are Talia's own, built from rules/
- Proposed change: Move the prefix list into rules/quests/style.json.
- Follow: rules/quests/style.json

### A7-024: Main services have no common lifecycle interface for pack switch or quit

**Status: fixed 2026-12-28: 34 services share one lifecycle interface, and the order they run in is written out in four lists** · Severity low · Effort medium · Risk medium

- Where: `app/src/main/index.ts`
- Claim: Services name their teardown reset, close, stop, dispose, forget, invalidate, detach, clear or packClosed, and are wired into pack switch and quit by two hand-kept lists.
- Evidence: services/*.ts: reset() in generators, guideme, packAnalysis, packLogs, packSetup, structureLibrary, worldgenLibrary; invalidate() in liveTags; forget() in packIntelReader; close() in companion, workspaces, modLibrary; stop() in recipeDrafts, loopWatch; dispose() in storageBudget, scratchServer. main/index.ts packServices lists 21 adapter objects and the will-quit handler a second list. Services left out of packServices (echoes, fluids, recipe layouts, overrides) rely on their own cache keys instead.
- Rule: expected practice: one start, reset and dispose contract, so a new service cannot be forgotten
- Proposed change: Declare a PackService interface (reset, noteChanges, dispose) that services implement directly, and register instances in one list used by both pack switch and quit.
- Follow: generators.ts (reset and noteChanges)

### A7-025: One 2,227-line main entry file wires every service by hand

**Status: fixed 2026-12-28: the entry file went from 2,312 lines to 12, with the wiring in 20 modules; the old and new builds write the same log lines in the same order** · also lens 9 · Severity low · Effort large · Risk medium

- Where: `app/src/main/index.ts`
- Claim: app/src/main/index.ts builds about every service, the MCP tool dependencies, the pack lifecycle, the game launch and the window in one module with forward references between module-level values.
- Evidence: File length 2,227 lines. Services refer to others declared later through closures (for example liveTags, companion, scratch, storage), and a new pack-scoped service has to be added by hand to packServices or it keeps state across a pack switch.
- Rule: expected practice: a composition root stays small enough that lifecycle order can be reviewed; splitting by area avoids missed registrations
- Proposed change: Split into launch/data-root setup, service construction by area, pack lifecycle and window creation modules.

### A7-026: Some runners parse their input a second time and others trust the protocol

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/mcp/questWrites.ts`
- Claim: crash_analyze, pack_timings, quests_add, quests_delete and quests_replace re-run the zod parse protocol.ts already did, while the other runners use the typed input.
- Evidence: gameTools.ts crashAnalyze and packTimings take raw: unknown; questWrites.ts questsAdd and questsDelete and writes.ts questsReplace call .parse on input typed as already parsed.
- Rule: expected practice: parse at the edge, then trust the type (the house data and schemas standard, Schemas at every boundary).
- Proposed change: Type these runners like the rest and drop the second parse.
- Follow: the typed runners (packTools.ts)

### A7-027: Some services spell out the quest folder instead of using questRoot

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/questImagery.ts`
- Claim: The quest book's location is written as literal path parts in two services while the others take it from core/quests/questBook.
- Evidence: questImagery.ts #namespace() joins 'config','ftbquests','quests' and packAnalysis.ts noteChanges() joins 'config','ftbquests'; questEdits.ts and questStudio.ts use questRoot()/QUEST_FOLDER.
- Rule: the project conventions 'Code rules': version dialect and paths are never inferred inside a feature.
- Proposed change: Use questRoot(packRoot) / QUEST_FOLDER in both places.
- Follow: services/questStudio.ts

### A7-028: Recipe capture replies skip the live reply schemas other services use

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/recipeCaptures.ts`
- Claim: The jei.generation and jei.capture answers are read by hand-coercing unknown fields instead of being validated with readReply.
- Evidence: shared/liveReplies.ts has no jei.capture or jei.generation entry; recipeCaptures.ts casts reply['captures'] and reply['missing'] and coerces with num()/String(). questSync, recipeDrafts, packSetup, liveClients and openWorldEvaluator parse their replies with readReply. The stored capture JSON is also cast with `as Stored` and only its version is checked.
- Rule: the house data and schemas standard 'Schemas at every boundary'; the project conventions 'Code rules'.
- Proposed change: Add the two replies and the stored capture to the zod schemas in shared and parse with readReply.
- Follow: services/questSync.ts (readReply)

### A7-029: Only the items toolbar has themed dropdowns

**Status: fixed 2026-12-29 by decision: every dropdown takes one look with the app's own open list, and a closed dropdown is as wide as its longest entry (131.8 px with a short entry, a long entry and the list open, measured on one). Checked on 2026-12-30 in the light theme (contrast 11.2 closed, 10.6 in the list, 7.4 hovered, 5.9 selected, nothing clipped), in the Issues toolbars and with a very long entry; a closed dropdown is now 29 px like an input and a long entry stops before the arrow. Approved from pictures and in since 2026-12-30: every dropdown goes through one shared part, a cut entry ends in an ellipsis and shows the full entry on hover, buttons are 29 px app wide, and the Issues sidebar dropdowns wrap when they do not fit. Segmented tabs (26 px) and the keybind export button (27.6 px) keep their smaller size** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/theme.css`
- Claim: Only selects inside .items-toolbar use appearance: base-select; selects in every other module keep the native popup.
- Evidence: theme.css has one base-select rule block, scoped to .items-toolbar; 63 renderer files hold a &lt;select&gt;.
- Rule: the house design system standard section 2: a shared Select component
- Proposed change: Move the base-select rules to a shared select class and apply it to every toolbar and form.
- Follow: .items-toolbar select

### A7-030: Sidebar filter text is lost on a view switch in several sidebars

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/renderer/src/views/TagsView.tsx`
- Claim: Sidebars are unmounted when another view is picked, and several of them lose their filter text and tool-view settings; GuideMe keeps its filter in useKept, the Items query is saved in the layout, the Issues filter lives in a module store and Search stays mounted.
- Evidence: useState filter text: TagsView, ModsView, StructuresView, LootSidebar, BuildersSidebar, CommandsSidebar, SpawnersSidebar, TradingSidebar, LibrarySidebar, WorldsView. useKept: GuideSidebar (queries). shell/Sidebar.tsx keeps only explorer and search mounted. The same split holds for view state: views/worldgen/WorldgenViews.tsx holds view mode, seed, scale and centre in useState while worlds/WorldBuilder.tsx uses useKept. Filter inputs also differ: some are type="search", others plain, and Escape clears only LootSidebar's item box, FolderView and Settings.
- Rule: expected practice: the same control behaves the same way in every module
- Proposed change: Add one SidebarFilter component that keeps its text under a per-view key and clears on Escape, and use it in every sidebar.
- Follow: GuideSidebar.tsx

### A7-031: Deleting saved work asks for confirmation in some views only

**Status: fixed 2026-12-28: one click discards everywhere, with an Undo notice** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/generators/GeneratorsSidebar.tsx`
- Claim: Draft discard buttons delete stored work on one click with no confirmation or undo, while file and theme deletion confirm and loot Discard all needs a second click.
- Evidence: GeneratorsSidebar.tsx, CommandsSidebar.tsx, BuildersSidebar.tsx discard() and RecipeDrafts.tsx discard call the delete IPC directly; Explorer.tsx trash and SettingsView theme remove use dialog.confirm; LootView.tsx uses 'Click again to discard'.
- Rule: expected practice: irreversible actions behave the same way in every module
- Proposed change: Give draft discard an Undo notice (or one shared confirm) and use it everywhere.
- Follow: explorer (confirm) or an undoable discard

### A7-032: Three ways to handle a failed IPC call, one of which reports a crash

**Status: fixed 2026-12-27 in the quests, library, trading, worldgen, generators, skills and analysis views; no lint rule** · Severity low · Effort medium · Risk low

- Where: `app/src/renderer/src/views/quests/QuestSidebar.tsx`
- Claim: Modules wrap IPC calls in attempt(), in a local catch, or in nothing, and an unwrapped rejection reaches the unhandledrejection handler, which files it as a renderer crash.
- Evidence: api.ts exports attempt() (log plus notice). Counted per view folder: attempt is used 12 times in settings and 10 in issues but never in analysis (33 invoke calls), worldgen (43), overrides (14) or sync (4). grep finds 31 "void invoke(" sites with no then or catch, among them quests.recheck, files.reveal in Explorer, ModsView, library, GuideMe tabs, and generators.saveDraft and spawners.saveDraft. appCrash.ts turns every unhandledrejection into appCrash.report. The specific quest save, mod report and image target cases are filed separately and are not counted here.
- Rule: the project conventions "Logging (always use it)": every new failure path logs before it returns; the house error handling standard
- Proposed change: Use attempt() for every user action, and add a lint check that rejects a bare "void invoke(".
- Follow: Settings and Issues (attempt)

### A7-033: Echo editor and two services pick the version dialect outside the table

**Status: fixed 2026-12-28; one live tool shares its log path between versions on purpose** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/trading/EchoEditor.tsx`
- Claim: The Echoes command form branches on the profile string, and the quest theme service and live_kubejs fall back to the 1.21.1 table when no profile is known, where other features refuse.
- Evidence: EchoEditor.tsx: const named = profile !== '1.21.1'. services/questThemes.ts: (profile ?? versionTables['1.21.1']).quests.theme. mcp/live.ts liveKubejs: (deps.profile() ?? versionTables['1.21.1']).logs.kubejs. The quest editor's own profile checks are filed separately.
- Rule: the project conventions "Code rules": version dialect is never inferred inside a feature; every shape comes from versionTables.ts
- Proposed change: Add an echo command shape column to versionTables.ts and make the two fallbacks an explicit "no known version" result.
- Follow: services that take VersionProfile and return early without one

### A7-034: Worlds is the only tabbed sidebar whose tabs cannot open in the editor

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/worlds/WorldsSidebar.tsx`
- Claim: Worlds draws its own segmented tabs without useLockedTab or data-sidebar-tab, so its three tabs have no "Open in Editor" menu and are not sidebar targets.
- Evidence: data-sidebar-tab and useLockedTab appear in BuildersSidebar, CrashView, GithubSidebar, GuideSidebar, PackItemsView, StructuresView and TradingSidebar (7 files); WorldsSidebar.tsx has neither and SIDEBAR_TAB_TITLES has no worlds entry. It also keeps its chosen tab in a createStore of its own and uses the "segmented" class where the others use "structure-tabs".
- Rule: expected practice: every tabbed sidebar offers the same tab actions
- Proposed change: Register worlds in SIDEBAR_TAB_TITLES and use the same tab strip, lock hook and tab-state method as the other tabbed sidebars.
- Follow: TradingSidebar

### A7-035: IPC channel prefixes and verbs do not follow the modules

**Status: fixed 2026-12-28: 247 of 426 channels and 19 of 31 events renamed to one written rule, with a test that keeps every channel on it** · Severity low · Effort large · Risk medium

- Where: `app/src/shared/ipc/pack.ts`
- Claim: Channel names use different prefixes and verbs for the same kind of operation across modules.
- Evidence: shared/ipc holds 419 quoted channel names across the contracts. Recipes, Loot and Tags share the prefix analysis.; "log." and "logs." both exist; removal is delete (commands.deleteDraft, shops.delete), discard (worldgen.discard, recipeDrafts.discard) or remove (analysis.removeRecipe, companion.remove); writing is write (files.write, issues.write), save (shops.save, nbt.save) or apply (overrides.apply).
- Rule: expected practice: a channel name predicts its module and verb
- Proposed change: Write the naming rule next to the contracts, apply it to new channels and rename old ones only when a module is reworked.
- Follow: shops.* (prefix is the module, verbs list/save/delete)

### A7-036: Version profile ids are retyped in several shared schemas

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/shared/library.ts`
- Claim: The two profile ids are written literally in several modules rather than taken from one list, so adding a version means finding each copy.
- Evidence: The literal pair appears in shared/library.ts, shared/setup.ts, shared/instances.ts, shared/questFields.ts, main/core/skills/skillChecks.ts and main/services/skills.ts.
- Rule: the project conventions, Code rules (a new version is a new column, not a new branch in feature code)
- Proposed change: Export one PROFILE_IDS tuple and profileIdSchema from shared and use them in all six places.
- Follow: one shared profile-id schema beside versionTables

### A7-037: Two shared exports named ASSET_KINDS hold unrelated lists

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/shared/packIntel.ts`
- Claim: library.ts and packIntel.ts both export ASSET_KINDS with different values, so an import from the wrong module can type-check as a string list and filter nothing.
- Evidence: library.ts ASSET_KINDS lists 34 kinds such as itemTexture; packIntel.ts ASSET_KINDS lists 10 folder names such as textures (used by app/src/main/core/index/assetCatalog.ts). The assets_find MCP tool in mcp.ts declares a third vocabulary (item_texture, block_texture and so on).
- Rule: expected practice: one name means one thing across the shared layer
- Proposed change: Rename the packIntel list to ASSET_FOLDERS.
- Follow: library

### A7-038: MCP suites build tool dependencies two ways, many by casting partial objects

**Status: fixed 2026-12-28: tool results are parsed against schemas** · Severity low · Effort medium · Risk low

- Where: `app/test/mcpMod.test.ts`
- Claim: Some MCP test suites use helpers.stubDeps and others cast hand-made partial objects to ToolDeps, and neither way lets the type checker catch a new dependency.
- Evidence: "as unknown as ToolDeps" or "as ToolDeps" appears 21 times in mcpMod.test.ts, 5 in mcpLive, 3 each in bytecode, mcpOutput and mcpWorld and in about 16 more files; stubDeps is used in 8 test files besides helpers.ts.
- Rule: the house testing standard; expected practice: one typed test double
- Proposed change: Build every suite's dependencies with stubDeps(root, extra) and drop the casts.
- Follow: test/helpers.ts stubDeps

### A7-039: Check scripts choose their test pack in three different ways

**Status: fixed 2026-12-27** · Severity low · Effort medium · Risk low

- Where: performance harness (dev only)
- Claim: Check scripts pick their test pack in three different ways, many by a hard-coded machine path, so they cannot be redirected together.
- Evidence: A shared instance table, an environment override and per-file path constants all coexist.
- Rule: the project conventions, Reference material on this machine: nothing hard-codes a drive letter
- Proposed change: Read the roots from one settings file or environment variables through a shared helper.
- Follow: a performance check script (environment override with a default)

### A7-041: Ctrl+S does not save Settings

**Status: fixed 2026-12-28: Ctrl+S saves Settings** · Severity low

- Where: `app/src/renderer/src/workbench.ts`
- Claim: Pressing Ctrl+S on the Settings tab did nothing.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Route Ctrl+S on the settings tab to `saveSettings`.

### A7-042: The Only one checkbox sits above its label

**Status: fixed 2026-12-28: the checkbox sits beside its label** · Severity low

- Where: `app/src/renderer/src/views/quests/RewardForm.tsx`, `theme.css`
- Claim: In the reward form the Only one checkbox sat above its label.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Screenshot it; fix the form rule that overrides the inline layout.

### A7-043: The GuideMe folder list puts resource packs above KubeJS

**Status: fixed 2026-12-28: Edit in pack lists folders in load order with switched-off packs last, and since 2026-12-29 they are marked with a dimmed (off)** · Severity low

- Where: GuideMe pack folder list
- Claim: The GuideMe pack folder list puts every resource pack, disabled ones included, above KubeJS.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Order the folders as the game loads them and mark disabled packs.

### A7-044: The Tags sidebar shows nothing when the filter matches nothing

**Status: fixed 2026-12-30; the line uses the shared component, was checked in the built app and was approved from a picture** · Severity low

- Where: `app/src/renderer/src/views/TagsView.tsx`
- Claim: The Tags sidebar rendered an empty tree when its filter matched nothing, where every other sidebar shows a no-match line.
- Evidence: Read on 2026-12-29: the view had no branch for an empty result. Found during the fix session, not by the audit.
- Proposed change: Show the shared no-match line.
