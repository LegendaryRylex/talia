---
title: "Lens 8: Questionable and unused features"
description: "Audit findings on questionable and unused features."
sidebar:
  label: "8. Questionable and unused features"
  order: 9
---

Questionable and unused features. This page lists 24 findings, 16 of them added during the fix session. Every finding from the audit itself was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## Medium severity

### A8-009: A field error from a shop save keeps Save blocked

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/renderer/src/views/trading/ShopView.tsx`
- Claim: After a shop save returned an error on a field, Save stayed blocked until the shop was reloaded, even after the field was changed.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Clear that field's server error when the field changes.

### A8-010: Staged quest and loot edits are not kept for crash recovery

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/renderer/src/recovery.ts`
- Claim: Staged quest, reward table and loot edits were not in the crash recovery stash, so a crash lost them.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Stash each registered unsaved-work source beside the documents.

### A8-012: Unsaved shop forms are not kept for crash recovery

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/renderer/src/views/trading/tradeDrafts.ts`
- Claim: Unsaved shop forms were not kept for crash recovery, and renaming did not move their tab.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Add the three handler members.

### A8-015: Remove everywhere leaves items inside grouped entries

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/main/core/loot/lootEdits.ts`
- Claim: Remove everywhere left copies of an item that sat inside grouped loot entries.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Walk `children` of composite entries when removing a variant.

### A8-016: A fifth notice drops the oldest Undo

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/renderer/src/api.ts`
- Claim: At most four notices showed, so a fifth removed the oldest one and its Undo.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Drop the oldest notice without actions first.

### A8-018: The read-only banner does not follow the companion

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/renderer/src/writeBlock.tsx`
- Claim: The read-only banner did not refresh when the companion connected or dropped.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Recheck on the live client change event.

### A8-020: Reveal in Explorer does not scroll to the file

**Status: fixed 2026-12-28** · Severity medium

- Where: Explorer tree
- Claim: After the Explorer tree was virtualised, Reveal in Explorer opened the folders but never scrolled to the file. It was found in the built copy before the commit.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Scroll the virtualised tree to the file.

## Low severity

### A8-001: The spec status table calls built features Planned and omits F42

**Status: fixed 2026-12-29 in the spec's status table: F29 to F37 and F39 to F42 read Built with what is left; the edit waits uncommitted for the owner's commit of that file** · Severity low · Effort small · Risk low

- Where: feature spec
- Claim: The status table says F29 to F31, F32 to F37 and F39 to F41 are not started although they ship, and it has no row for F42.
- Evidence: The rows read 'Planned | all of it'. The sub-specs under docs/builders, docs/economy and docs/recipe-captures mark their steps built, and the merged builders sidebar, ShopView.tsx and recipeCaptures.ts are in app/src. docs/recipe-captures/SPEC.md names F42 (recipe type drawings) as built.
- Rule: Talia project rules: feature ids and status in FEATURE_SPEC.md are the source of truth for scope.
- Proposed change: Update the rows to the sub-specs' state and add F42.
- Feature id: F29-F31, F32-F37, F39-F42
- Recommendation: keep

### A8-002: Quest Review has no feature entry in the spec

**Status: fixed 2026-12-29: Quest Review has an entry under F17; the edit waits uncommitted for the owner's commit of that file** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/review/ReviewController.java`
- Claim: A whole in-game feature ships in the public companion with no F-id or behaviour in the feature section of the spec.
- Evidence: review/ is 12 classes (about 1,600 non-blank lines in the 1.21.1 tree), present in both trees, reached from a side button in the quest book and four key binds. A search of FEATURE_SPEC.md for "Quest Review" finds only the decision row D12.
- Rule: expected practice: the spec is the source of truth for scope (the house baseline, The spec is the source of truth)
- Proposed change: Add its behaviour to the F17 companion section or give it an id.
- Feature id: no spec id
- Recommendation: keep

### A8-003: live_assistant and live_showoff have no spec id and no Integrations row

**Status: fixed 2026-12-28: the mod is public and has a spec entry and an Integrations row** · Severity low · Effort small · Risk low

- Where: `app/src/main/mcp/liveAssistant.ts`
- Claim: Two MCP tools drive a third-party mod that neither the feature spec nor the integrations list names.
- Evidence: A search of the spec and the integrations list found no mention; the tools have tests.
- Rule: the project conventions: the spec is the source of truth for scope; every mod TALIA supports is a row in integrations.ts
- Proposed change: Record the tools in the spec, and list the mod under integrations if it is publicly released; otherwise move the tools out of app/.
- Feature id: no spec id
- Recommendation: keep

### A8-004: Migration from the app's former name is still shipped

**Status: fixed 2026-12-28: removed, approved by name** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/legacyData.ts`
- Claim: Data-folder and pack-folder renaming from the app's former working name still runs on start and workspace open, although there has been no public release.
- Evidence: services/legacyData.ts and services/legacyPack.ts are called from start-up and from opening a workspace; the feature spec has no entry for them.
- Rule: expected practice: one-off migrations are removed once every install that needs them has run them.
- Proposed change: Before the first public release, confirm the internal installs have migrated and remove both modules and their tests.
- Feature id: no spec id
- Recommendation: remove

### A8-005: Reward stack builder duplicates adding a reward in the quest editor

**Status: fixed 2026-12-28: the builder is in the reward form and the view is retired, approved by name** · Severity low · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/quests/RewardBuilder.tsx`
- Claim: The separate builder view only copies an entry to the clipboard for hand pasting, while the quest editor and reward table editor now add rewards with fresh ids directly.
- Evidence: Reached from palette command quests.rewardBuilder and a gift button in QuestSidebar. It offers item, currency and XP only; RewardForm covers every reward type and QuestEditor AddChild stages the reward. Its own text says TALIA does not add the reward to a quest. What it has over them is the StackBuilder component editor. No usage data.
- Rule: expected practice: one way to do a task
- Proposed change: Offer StackBuilder for item components inside RewardForm and the quest editor, then retire the view.
- Feature id: F5
- Recommendation: merge into F5 quest editor

### A8-006: Several mods with built-in support have no Integrations menu row

**Status: fixed 2026-12-29 by decision: rows for Configured Defaults, Default Options, Lithostitched, Tectonic and VillagerConfig; the spec says mods reached only through live tools get no row** · Severity low · Effort small · Risk low

- Where: `app/src/shared/integrations.ts`
- Claim: The Integrations menu claims to list every supported mod but leaves out mods that have their own forms or tools.
- Evidence: INTEGRATIONS has 9 rows. Built-in support also exists for VillagerConfig (Trading and generators), Modern Industrialization (live_mi_power, live_mi_pipe, live_mi_multiblock), Carry On (live_carryon), NeoSync (live_neosync), ComputerCraft (live_computer), lithostitched (World Generator) and Configured Defaults and Default Options (Keybinds). None has a row. Use: activity views and MCP tools.
- Rule: FEATURE_SPEC.md F5, Integrations menu: 'A mod that gains built-in support gets a row in the table.'
- Proposed change: Add a row for each supported mod, or narrow the spec sentence to the mods a user installs to unlock a module.
- Feature id: F5
- Recommendation: keep

### A8-007: About twenty MCP tools are in no feature entry of the spec

**Status: fixed 2026-12-29: the 29 tools are listed in the spec, and a rescan finds no registered tool missing from it; the edit waits uncommitted for the owner's commit of that file** · Severity low · Effort medium · Risk low

- Where: `app/src/shared/mcpLiveTools.ts`
- Claim: A group of registered MCP tools has no mention in FEATURE_SPEC.md, so scope, gating and acceptance are not recorded for them.
- Evidence: Comparing the tool names in app/src/shared/mcp*.ts with the text of FEATURE_SPEC.md found no mention of editor_tabs, index_rebuild, index_refresh, jars_class, jars_refs, live_attack_block, live_attack_entity, live_create_world, live_extract, live_insert, live_item, live_join_server, live_kill, live_leave_world, live_options, live_signal, live_wait_until, overrides_write, pack_timings, quests_preview, quests_replace and structures_blocks (22; live_assistant and live_showoff are filed separately). The live ones are described in app/docs/live-testing.md and several have unit tests.
- Rule: Talia project rules: FEATURE_SPEC.md is the source of truth for scope; change the spec first when scope changes.
- Proposed change: Add the tools to the F12 tool tables with their read or write kind.
- Feature id: F12
- Recommendation: keep

### A8-008: Five settings can be changed only by editing settings.json

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/shared/settings.ts`
- Claim: The raw-material tags, the presets folder, the kept worldgen runs, the scratch server memory and the ignored keybind mods have no control in Settings.
- Evidence: Searching app/src/renderer for rawMaterialTags, presetsFolder, keepRuns, serverMemoryMb and ignoredMods returns no hit; the main process reads all five (index.ts, scratchServer.ts, keybinds.ts, packAnalysis.ts). The only route is Open Settings File (JSON).
- Rule: FEATURE_SPEC.md F6 presets ('under a folder set in Talia settings') and F8 Raw materials; expected practice: a documented setting has a control.
- Proposed change: Add the five fields to the matching Settings tabs.
- Feature id: F6, F8, F23, F27
- Recommendation: keep

### A8-011: The quit dialog and crash report count only files

**Status: fixed 2026-12-28: the close dialog counts files and staged changes** · Severity low

- Where: `app/src/main/index.ts`
- Claim: The quit dialog spoke only of files with unsaved changes, and the crash report counted documents only, so staged changes were not mentioned.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Word the dialog from the unsaved-work registry and include staged items in the count.

### A8-013: A second inventory restore overwrites the previous inventory

**Status: fixed 2026-12-28: an inventory restore keeps the last five replaced inventories, checked in game on both versions** · Severity low

- Where: `app/companion/neoforge-*/.../LiveInventory.java`
- Claim: A second inventory restore overwrites the saved previous inventory.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Keep numbered previous snapshots, or leave it and document it.

### A8-014: Some modded trade listings may still search the world

**Status: fixed 2026-12-29: one of the two test instances had such a listing, a modded villager's ore vein map trade, which makes a new map each time it is asked. A listing is no longer asked when its code, or the code it hands over to, makes maps or searches the world, and a listing that still offers a filled map is asked only until that first map. In a real game the old export left 10 map files and the new one leaves none; 438 of the other 440 trade rows are identical and the other two differ only in a run-time name** · Severity low

- Where: `app/companion/neoforge-*/.../TradeExport.java`
- Claim: A modded trade listing that searches the world without a structure or map field is still sampled.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Test against such a listing; add a time limit or a deny list.

### A8-017: A failed export is reported as refused

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/main/services/packSetup.ts`
- Claim: An export that failed to save was reported as refused by the game.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Say "did not finish the export" for any status other than stopped, then the game's message.

### A8-021: The quest delete prompt ignores Escape

**Status: fixed 2026-12-28** · Severity low

- Where: quest delete prompt
- Claim: The quest delete prompt did not close on Escape.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Close it on Escape.

### A8-022: A tall texture is cut to a square

**Status: fixed 2026-12-28** · Severity low

- Where: quest and skill views
- Claim: A tall texture with no animation file was cut to its top square in quest and skill views.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Show the whole texture.

### A8-023: The trader preset list offers rows that cannot be loaded

**Status: fixed: the trader schema and the trader list already keep jar functions out** · Severity low

- Where: trader preset list
- Claim: The trader preset list offers function files from jars that cannot be loaded.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Leave those rows out or make them load.

### A8-024: The new shop name is lost after a crash

**Status: fixed 2026-12-28: the new shop form keeps its names after a crash** · Severity low

- Where: new shop form
- Claim: The name typed into the new shop form is not kept after a crash.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Keep the name in the recovery stash.

### A8-025: A quest reload is refused just after the book loads

**Status: fixed 2026-12-29: the companion remembers what the book held after a load that left it unsaved and lets the reload through while it still matches; a real unsaved edit is still refused. Checked in game on both versions** · Severity low

- Where: companion quest reload
- Claim: A quest reload from the companion is refused right after a book loads, because the quests mod marks its own book unsaved while loading it.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Do not treat the change made during loading as unsaved work.
