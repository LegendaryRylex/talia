---
title: "Lens 8: Questionable and unused features"
description: "Audit findings on questionable and unused features."
sidebar:
  label: "8. Questionable and unused features"
  order: 9
---

Questionable and unused features. This page lists 8 findings. Every one was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## Low severity

### A8-001: The spec status table calls built features Planned and omits F42

**Status: open** · Severity low · Effort small · Risk low

- Where: feature spec
- Claim: The status table says F29 to F31, F32 to F37 and F39 to F41 are not started although they ship, and it has no row for F42.
- Evidence: The rows read 'Planned | all of it'. The sub-specs under docs/builders, docs/economy and docs/recipe-captures mark their steps built, and the merged builders sidebar, ShopView.tsx and recipeCaptures.ts are in app/src. docs/recipe-captures/SPEC.md names F42 (recipe type drawings) as built.
- Rule: Talia project rules: feature ids and status in FEATURE_SPEC.md are the source of truth for scope.
- Proposed change: Update the rows to the sub-specs' state and add F42.
- Feature id: F29-F31, F32-F37, F39-F42
- Recommendation: keep

### A8-002: Quest Review has no feature entry in the spec

**Status: open, left 2026-12-27: the fix is a spec edit** · Severity low · Effort small · Risk low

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

**Status: open, held for Rylex: add menu rows or narrow the spec sentence** · Severity low · Effort small · Risk low

- Where: `app/src/shared/integrations.ts`
- Claim: The Integrations menu claims to list every supported mod but leaves out mods that have their own forms or tools.
- Evidence: INTEGRATIONS has 9 rows. Built-in support also exists for VillagerConfig (Trading and generators), Modern Industrialization (live_mi_power, live_mi_pipe, live_mi_multiblock), Carry On (live_carryon), NeoSync (live_neosync), ComputerCraft (live_computer), lithostitched (World Generator) and Configured Defaults and Default Options (Keybinds). None has a row. Use: activity views and MCP tools.
- Rule: FEATURE_SPEC.md F5, Integrations menu: 'A mod that gains built-in support gets a row in the table.'
- Proposed change: Add a row for each supported mod, or narrow the spec sentence to the mods a user installs to unlock a module.
- Feature id: F5
- Recommendation: keep

### A8-007: About twenty MCP tools are in no feature entry of the spec

**Status: open, left 2026-12-27: a spec edit** · Severity low · Effort medium · Risk low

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
