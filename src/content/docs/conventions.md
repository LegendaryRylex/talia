---
title: Conventions
description: The rules TALIA's modules share today, where they still differ, and which module to copy when you add one.
sidebar:
  order: 7
---

A module is an activity-bar module and the code behind it. All paths are under `app/`.

## What is uniform

| Rule | What it means | Shared piece |
|---|---|---|
| Every view is declared in one list | An activity-bar view has an id in `SIDEBAR_VIEWS`, a title, a look and a sidebar component. The last three are records typed over the ids, so a missing one fails the type check. | `src/shared/activityBar.ts`, `src/renderer/src/activity.ts`, `src/renderer/src/shell/Sidebar.tsx` |
| The renderer reaches the main process through declared channels | Each channel has a zod schema for its input and its output, in a contract fragment, and its name is dotted (`keybinds.set`). The dispatcher rejects an unknown channel or a value that does not match. | `src/shared/ipc.ts`, `src/shared/ipc/`, `src/main/ipc/dispatcher.ts` |
| Handlers are grouped by area | A handler file exports a slice of channels, and `createDispatcher` takes all of them. Its type requires a handler for every channel. | `src/main/ipc/handlers/`, `src/main/index.ts` |
| A throwing handler is logged once, centrally | The dispatcher logs it with secrets redacted and returns a `failed` result, so the renderer call rejects. | `src/main/ipc/dispatcher.ts` |
| Logging has two entry points and no `console.*` | Main, worker and core code calls `createLogger('<scope>')`. The renderer calls `uiLog`, which sends the record over `log.write`. | `src/main/logging/log.ts`, `src/renderer/src/log.ts` |
| Version differences come from the profile | Paths, folder names and formats are fields of `VersionProfile`, as keybinds, generators, commands and the companion use it. A few views still break this (see A7-013 and A7-033 below). | `src/main/core/versionTables.ts` |
| TALIA keeps its own files under one data root | Settings, recovery drafts, themes, presets, snapshots and caches are folders or files inside it. In development it is `app/.talia-data/`. Writes into a pack, a game folder or a library folder the user chose are separate. | `src/main/services/dataRoot.ts` |
| Module saves to a pack are guarded | The file service refuses a path outside the workspace, a read-only workspace, `saves/` and `config/collapsiblegroups/` while the game runs, and `config/ftbquests/` while a world of the instance is open. Keybinds, generators and skills save through it. | `src/main/services/files.ts`, `src/main/core/instances/gameGuard.ts` |
| A writing handler is one step of edit history | Handlers that write wrap the call in `history.transaction(label, ...)`. | `src/main/ipc/handlers/` |
| Parsing that is heavy stays out of the renderer | Pack indexing, quest checks, crash digests and worldgen sampling run in the main process or its worker pool. | `src/main/workers/tasks.ts`, `src/main/workers/pool.ts` |
| Renderer state uses one store helper | Modules hold shared view state in stores made with `createStore`. When each store is cleared differs (see State). | `src/renderer/src/store.ts` |
| Tests are Vitest files in one folder | They are `test/<name>.test.ts` and run in a node environment. Suites that read real game files sit mostly in `test/corpus/` and depend on `TALIA_FIXTURES` or `TALIA_CORPUS`. | `vitest.config.ts`, `test/helpers.ts` |

## Where modules differ today

These entries come from the open findings on [uniformity](/talia/audit/uniformity/) and [repeated code](/talia/audit/repeated-code/). "Follow" is what a new module should copy. A shared home that is "proposed" is one a finding suggests and nobody has written yet.

### Registration

- Skills, Overrides, Content Sync, Mod Library and the Trial Spawners tab have no palette command or menu entry, while Quests has `view.quests` in the View menu. Follow Quests. (A7-006, open)
- The GuideMe sidebar declares a Themes tab that `SIDEBAR_TAB_TITLES` does not list, so opening it in the editor shows "This sidebar view no longer exists". Follow `SIDEBAR_TAB_TITLES` as the single source of tabs. (A7-016, open)
- Worlds draws its own segmented tabs, so they cannot open in the editor as other sidebar tabs can. Follow `TradingSidebar`. (A7-034, open)

### Sidebars and filters

- Several sidebars lose their filter text across a view switch; GuideMe keeps it. Tags, Mods, Structures, Loot, the builder sidebars and others lose it, and filter boxes differ in type and in Escape handling. Follow `GuideSidebar.tsx`. (A7-030, open)
- Rows in most sidebars are plain `div`s with mouse handlers only. Explorer has focusable rows, but Enter and the arrow keys open nothing. The finding names no module to follow and proposes one shared tree row. (A7-008, open)
- Sidebar tab strips are written by hand in eight views. A shared `SidebarTabs` component is proposed. (A3-063, open)
- There is no shared `ui/` folder, so tab strips, filter boxes and empty and loading lines are redone per module. `SidebarTabs`, `SidebarFilter`, `EmptyState` and `Loading` are proposed. (A3-058, open)

### State

- Issue and imagery tabs lose typed text when you switch tabs, while preset and theme tabs keep their drafts. Follow the markdown presets and their `presetEdits` store. (A7-001, open)
- Shop and Economy settings tabs lose unsaved edits on a tab switch and clear the dirty mark without a prompt. The finding names no module to follow and proposes a store keyed by resource URI. (A7-002, open)
- Spawner drafts are saved on a timer that unmount cancels, so the last edits can be lost. `WorldgenFileView.tsx` and `WorldgenEditor.tsx` flush on unmount. (A7-014, open)
- There is no shared reset on a pack switch. Some stores subscribe to the workspace and others do not, so typed command lines carry over to the next pack. Follow `keybindStore.ts`. (A7-009, open)
- Draft discard buttons delete on one click, while file and theme deletion confirm and loot "Discard all" needs a second click. Follow Explorer's confirm, or make the discard undoable. (A7-031, open)
- Command, generator and spawner services each carry their own draft store. A `BuilderDrafts` class in `src/main/services/builderStore.ts` is proposed. (A3-010, open)

### IPC and schemas

- Channel prefixes and verbs do not follow the modules: removal is `delete`, `discard` or `remove`, and writing is `write`, `save` or `apply`. Follow `shops.*`, where the prefix is the module and the verbs are `list`, `save` and `delete`. (A7-035, open)
- Some services check files read from disk with zod and a version, and others cast parsed JSON. Follow `editHistory.ts` and `guidePresets.ts`. (A7-004, open)
- Recipe capture replies are coerced by hand instead of going through `readReply`. Follow `services/questSync.ts`. (A7-028, open)
- KubeJS diagnostics are parsed with a schema, while quest, GuideMe and texture rule files are cast. Follow `scriptLint.ts`. (A7-021, open)
- Some MCP runners parse their input a second time. Follow the typed runners in `packTools.ts`. (A7-026, open)
- The two version profile ids are typed out in several shared schemas. Follow one shared profile id schema beside `versionTables`, which is proposed. (A7-036, open)
- The quest editor and reward builder compare the profile string instead of reading the dialect. Follow the `QuestDialect` route, from `versionTables.ts` through `quests.dialect`. (A7-013, open)
- The Echoes editor branches on the profile string, and two services fall back to the 1.21.1 table when no profile is known. Follow the services that take a `VersionProfile` and return early without one. (A7-033, open)

### Loading and error states

- Modules call IPC through `attempt()`, a local `catch` or nothing, and an unhandled rejection is filed as a renderer crash. Follow Settings and Issues, which use `attempt()`. (A7-032, open)
- Library search, library assets and port check can show a slower, older reply. Follow the markdown views, which use a live flag in the effect. A shared `useInvoke` hook is proposed. (A7-011, open)
- Some views print UTC cut from an ISO string and others show local time. Follow the NBT region and keybind views, which show local time. (A7-010, open)

### Logging

- The companion logs as `talia_companion` in the live handlers and under class names elsewhere. Follow the `talia_companion` name. (A7-020, open)

### Write guards

- Shops, Keybinds, Skills and generators tell you a write is blocked before you save, in different ways, while the quest editor, quest board and loot view show nothing until the save is refused. Follow Trading Shops, which shows a reason from the main process before editing. (A7-015, open)
- Hiding a problem or a recipe conflict type rewrites an unreadable list file with only the new entry. Follow `services/keybinds.ts` and `services/overrides.ts`, which refuse. (A7-005, open)
- Temp-and-rename writing is copied with different suffixes and cleanup, and none of the copies flushes to disk. One sync and async helper in `src/main/core` is proposed. (A3-011, open)
- Path containment is written several times, and the two exported `isInside` functions take their arguments in opposite order. Check which one you import. One `isInside` in `src/main/core/paths.ts` is proposed. (A3-012, open)
- The undo for MCP write tools is written six times. A `fileUndo` helper in `services/agentChanges.ts` is proposed. (A3-009, open)
- Five paths create a missing `pack.mcmeta`. One `missingPackMeta` function is proposed. (A3-013, open)
- The two quest services copy the same guarded save sequence. A shared `saveQuestFiles` is proposed. (A3-015, open)

### Tests

- Some MCP suites build tool dependencies with `stubDeps` and others cast partial objects to `ToolDeps`. Follow `stubDeps` in `test/helpers.ts`. (A7-038, open)
- Use `useTempDir` from `test/helpers.ts` instead of calling `mkdtempSync` yourself. (A3-020, A3-080, open)
- Use `buildZip` from the same file for zip fixtures. (A3-082, open)
- There is no shared fixture file writer yet, so suites define their own. One in `test/helpers.ts` is proposed. (A3-019, open)

### Main-process services

- Services name their teardown in many ways and are wired into pack switch and quit by two hand-kept lists. Follow `generators.ts`, which has `reset` and `noteChanges`. (A7-024, open)
- `src/main/index.ts` builds almost every service in one file. The finding names no module to follow and proposes splitting it by area. (A7-025, open)
- Two services spell out the quest folder. Follow `services/questStudio.ts`, which uses `questRoot` and `QUEST_FOLDER`. (A7-027, open)
- The loot catalogue reads `kubejs/data` without the KubeJS mod, while the index leaves it out. Follow `core/index/packIndex.ts`. (A7-022, open)
- Mod ids are read from jars by different readers that can disagree. `readArchiveMods` in `core/mods/modManifest.ts` exists and is the proposed shared reader. (A3-003, A3-005, open)

### Other

- Loot odds skip composite entries that the roller expands. Follow `loot/lootRoll.ts`. (A7-003, open)
- One quest check exempts a mod's ids from a constant in code. Follow `rules/quests/style.json`, where the other rules are data. (A7-023, open)
- The quest board and NBT menus can open off screen. Follow `shell/ContextMenu.tsx`, which already exists and clamps to the window. (A7-012, open)
- Use that `ContextMenu` for any new menu instead of building another. (A3-052, A3-056, open)
- Only colours, font families and z-levels are theme tokens. The finding names no module to follow and proposes text, radius, space and motion tokens. (A7-007, open)
- Only the items toolbar has themed dropdowns. Follow `.items-toolbar select`. (A7-029, open)
- Four segmented control styles exist. Follow `.segmented`. (A3-054, open)
- `library.ts` and `packIntel.ts` both export `ASSET_KINDS` with different lists. Follow `library.ts`; renaming the other to `ASSET_FOLDERS` is proposed. (A7-037, open)
- The companion translates only Quest Review. Follow `review/`, which uses lang keys. (A7-019, open)
- Some companion live ops give the wrong message on a multiplayer server. Follow `Live.noWorld()`. (A7-017, open)
- Companion handlers refuse either by returning a failure or by throwing. Follow `Live.Refusal`. (A7-018, open)
- The two companion version trees hold mostly the same code. Put code that does not differ by version in `companion/shared`, which both builds already compile. (A3-001, A3-002, open)

## For a new module

[Adding a module](/talia/adding-a-module/) lists every file in order. Make these choices the same way:

- Give it a `view.<name>` command and a View menu entry, as Quests does, and declare every sidebar tab in `SIDEBAR_TAB_TITLES`.
- Keep unsaved edits and filter text outside component state, as the `presetEdits` store and `GuideSidebar.tsx` do.
- Put its store in its own file and refresh it on a pack switch, as `keybindStore.ts` does.
- Give it its own contract fragment, name channels `module.verb`, and parse every file and reply with zod.
- Run every UI action that calls IPC through `attempt()`, and drop replies for inputs that have changed.
- Write through `FileService` inside a history transaction, and show why saving is blocked before the user edits.
- Add version differences as fields in `versionTables.ts`, never as profile string checks.
- Reuse `ContextMenu`, `stubDeps`, `useTempDir` and `buildZip` instead of adding copies.
