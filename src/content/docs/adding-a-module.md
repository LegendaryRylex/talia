---
title: Adding a module
description: Every file a new activity-bar module touches, in order, followed through two existing modules.
sidebar:
  order: 4
---

A module is an activity-bar icon, its sidebar and the code behind them. This page lists what a new one touches, in the order you would do it. All paths are under `app/`. Read [Architecture](/talia/architecture/) first if the split between main, preload, renderer and shared is new to you.

## The two examples

| Module | View id | Why it is here |
|---|---|---|
| Crashes and Logs | `crashes` | Small: it lists files and opens one, and writes nothing to the pack. |
| Keybinds | `keybinds` | Full: sidebar, editor tab, store, IPC, a main-process service that uses the pack index, pack writes and two MCP tools. |

"Keybinds" here means the pack's Minecraft key mappings. TALIA's own keyboard shortcuts are the `keys` of a command and the `keybindings` setting.

Keybinds runs no worker job, so step 9 takes its worker example from Crashes and Logs.

## 1. Declare the view

Add the id to `SIDEBAR_VIEWS` and its title to `SIDEBAR_TITLES` in `src/shared/activityBar.ts`. The position in `SIDEBAR_VIEWS` is the default icon order. A user with a saved arrangement gets a new view at the end.

If the sidebar has tabs, add them to `SIDEBAR_TAB_TITLES` in the same file. Crashes and Logs has `crash`, `disconnect` and `log`. Keybinds has none.

Then add a row to `VIEW_LOOKS` in `src/renderer/src/activity.ts`:

| Field | Meaning | `crashes` | `keybinds` |
|---|---|---|---|
| `icon` | codicon name, shown when no item icon is | `bug` | `keyboard` |
| `items` | item ids drawn as the icon once the pack index has icons | none | none |
| `command` | command whose shortcut appears in the tooltip | `view.crash` | none |

A view listed in `MENU_ONLY_VIEWS` has no activity-bar icon. Leave a new module out of that list.

## 2. Decide when it shows

`viewVisible` in `src/renderer/src/activity.ts` decides this. A view with no `case` shows whenever a pack is open. A view that must also work with no pack open goes into `WORKSPACE_FREE` and returns `true` before the workspace check.

Crashes and Logs has no `case`. Keybinds is in the group that needs a detected version profile. That group also returns `featureShipped('contentSync')`, so every view in it is hidden on a build channel that does not ship Content Sync (`beta` and `public` in `src/shared/channelFeatures.ts`). Don't add a new view to that group just because it needs a profile. Give it its own `case` that returns `facts.workspace.detection.profile !== null`.

## 3. Mount the sidebar and the editor tab

Add the sidebar component to the `VIEWS` record in `src/renderer/src/shell/Sidebar.tsx`. The record is typed over every view id, so the type check fails until you do.

| | Sidebar component | File |
|---|---|---|
| Crashes and Logs | `CrashFilesView` | `src/renderer/src/views/CrashView.tsx` |
| Keybinds | `KeybindsSidebar` | `src/renderer/src/views/keybinds/KeybindsSidebar.tsx` |

For a sidebar with tabs, read the locked tab with `useLockedTab` and put `data-sidebar-tab` on each tab button, as `CrashFilesView` does.

If the module has an editor tab, pick one of two kinds in `src/shared/resources.ts`.

| Kind | Add to | Content | Icon in `shell/icons.ts` | Example |
|---|---|---|---|---|
| View: one page per window | `VIEW_TITLES` | `VIEW_CONTENT` in `shell/EditorArea.tsx` | `VIEW_ICONS` | `keybinds`, opened with `openView('keybinds')` |
| Tool: one tab per target | `TOOL_TITLES` | `TOOL_CONTENT` in `shell/EditorArea.tsx` | `TOOL_ICONS` | `crash`, opened with `openTool('crash', path)` |

A tool whose target is a file path also goes into `PATH_TARGET_TOOLS`, so the tab title shows the file name.

## 4. Add commands and shortcuts

Add entries to the `commands` array in `src/renderer/src/commands.ts`. An entry has an `id`, a `title` and a `run`. `when` limits when it can run, `hide` closes the view it opened, and `keys` sets a default shortcut. A user's override is stored under the command id in the `keybindings` setting.

To put a command in the menu bar, add its id to `src/renderer/src/shell/menus.ts`.

| Module | Commands | Menu |
|---|---|---|
| Crashes and Logs | `view.crash` (show the sidebar), `crash.newest` (triage the newest report) | View and Help |
| Keybinds | `keybinds.open` (open the editor tab) | none |

The two differ: Keybinds has no command that shows its sidebar. Add a `view.<name>` command with `hide`, as Crashes and Logs does. See [Conventions](/talia/conventions/).

## 5. Hold state

Renderer state is kept in stores made by `createStore` and read with `useStore`.

| | Store | Refreshes when |
|---|---|---|
| Crashes and Logs | `files`, declared in `CrashView.tsx` | the workspace changes (cleared, then read again) |
| Keybinds | `keybindState` and `keybindFocus` in `views/keybinds/keybindStore.ts` | a watched file changes (`files.changed`), the companion status changes, or the pack changes |

Keybinds also guards against overlapping reads: a refresh asked for while one is running is queued once. Put a new module's store in its own file, as Keybinds does.

`useKept` and `useFold` in `src/renderer/src/kept.tsx` hold view state such as the open tab or a folded group in memory. A preference that must survive a restart needs a key in `src/shared/settings.ts`. Keybinds has `keybinds.ignoredMods` there. Data that belongs to the pack is written as a pack data file instead, as the ignored conflicts are. See [Settings keys](/talia/interfaces/settings-keys/).

## 6. Define the channels

Every call into the main process is a channel with a zod schema for its input and its output.

1. Put the data schemas in `src/shared/<module>.ts`.
2. Add a contract fragment in `src/shared/ipc/`.
3. Spread the fragment into `ipcContract` in `src/shared/ipc.ts`.

```ts
export const keybindsContract = {
  'keybinds.state': { input: none, output: keybindStateSchema },
  // ...
} as const satisfies ContractFragment
```

| | Data schemas | Contract | Channels |
|---|---|---|---|
| Crashes and Logs | `shared/crash.ts` | `shared/ipc/pack.ts`, shared with other features | `crash.list`, `crash.newest`, `crash.triage` |
| Keybinds | `shared/keybinds.ts` | `shared/ipc/keybinds.ts` | `keybinds.state`, `keybinds.pick`, `keybinds.set`, `keybinds.ignore` |

Give a new module its own fragment, as Keybinds does. The preload needs no change, because `invoke` is generic. The dispatcher in `src/main/ipc/dispatcher.ts` rejects an input or an output that does not match its schema. A channel that carries private text or very frequent traffic goes into `untracedChannels` in `shared/ipc.ts`. See [IPC channels](/talia/interfaces/ipc-channels/).

If the main process has to push changes to the renderer, declare an event in `src/shared/events.ts`.

## 7. Write the handler

A handler file in `src/main/ipc/handlers/` exports a function that returns a `HandlerSlice` for its channel prefix. Add its spread to the `createDispatcher` call in `src/main/index.ts`. The dispatcher's type requires every channel, so a missing handler fails the type check.

| | Handler |
|---|---|
| Crashes and Logs | `packHandlers` in `handlers/pack.ts` |
| Keybinds | `keybindsHandlers` in `handlers/keybinds.ts` |

Keep the handler thin. A handler that writes wraps the call in `history.transaction(label, ...)`, so the change is one step of edit history. `keybinds.set` and `keybinds.ignore` do this.

## 8. Put the logic in core and a service

| | Core code (`src/main/core/`) | Service (`src/main/services/`) |
|---|---|---|
| Crashes and Logs | `crash/crashDigest.ts` | `crashTriage.ts`: plain functions that list files in a game folder |
| Keybinds | `keybinds/` (`conflicts.ts`, `keyLines.ts`, `rows.ts`, `ignores.ts`) | `keybinds.ts`: the `Keybinds` class |

`Keybinds` takes everything it depends on through its constructor: the file service, the pack index (`intel.langNames`), the pack root, the version profile, the read-only reason and the companion's export. `src/main/index.ts` builds it. Follow that shape when the service has state or writes, because a test can then pass in fakes.

## 9. Move heavy work to a worker

Add a job to the `tasks` object in `src/main/workers/tasks.ts` and call it through the pool with `pool.run(name, input)`. Parsing and jar scans never run in the renderer.

Crashes and Logs does this: the `crash.triage` handler runs the `crash.digest` job, which reads and digests the file. Keybinds has no job. It reads a few small text files in the main process.

## 10. Take version differences from the profile

Paths, folder names and file formats that depend on the Minecraft version go in `VersionProfile` in `src/main/core/versionTables.ts`, with one value per profile. A new difference is a new field there, not a version check in feature code.

Keybinds adds a `keybinds` entry to each profile (modifiers and defaults files), and the service receives the profile through a function. Crashes and Logs writes `crash-reports`, `debug` and `logs` directly in `crashTriage.ts`. Follow Keybinds.

## 11. Log

Main-process, worker and core code uses `createLogger('<scope>')` from `src/main/logging/log.ts`. The renderer uses `uiLog` from `src/renderer/src/log.ts`. Don't use `console.*`.

The dispatcher already logs a handler that throws and traces each call when tracing is on. You add warnings for skipped or unreadable input, an `info` line that summarises a long job, and a log line on every new failure path with the path or id involved.

The scopes are `crash` for Crashes and Logs, and `keybinds` and `mcp-keybinds` for Keybinds. They differ on unreadable input: Keybinds logs every read error except a missing file, while the listing functions in `crashTriage.ts` skip silently. Follow Keybinds. In the renderer, wrap a user action in `attempt(scope, what, run)`, which logs the error and shows a notification.

## 12. Guard pack writes

Never write to a pack with `node:fs`. Use `FileService` in `src/main/services/files.ts` (`write`, `writeBytes`, `create`, `rename`, `remove`, `trash`). Each of these refuses:

- a path outside the open workspace
- a read-only workspace
- `saves/` and `config/collapsiblegroups/` while the game is running
- `config/ftbquests/` while a world of the instance is open

The folder list is `LIVE_FOLDER_RULES` in `src/main/core/instances/gameGuard.ts`. `FileService` also records the change in edit history. A refusal comes back as a result with `ok: false`, so check it.

Crashes and Logs writes nothing. Keybinds shows the pattern to follow:

- `refusal(name, choice)` says why a write is not allowed, including the read-only reason, before anything is attempted.
- `set` passes the file's modification time to `writeBytes`, so a file changed in the meantime is refused.
- A refused result is logged and thrown.

## 13. Add MCP tools

Do this when the module's data should be reachable from the MCP server.

1. Define the tools in a `mcp<Name>Tools.ts` file in `src/shared/`: `title`, `kind` (`read`, `write`, `game` or `open`), `description` and a zod `input`.
2. Spread it into `mcpTools` in `src/shared/mcp.ts`.
3. Write the runners in `src/main/mcp/<name>Tools.ts`, typed as `ToolRunners<typeof ...>`.
4. Spread the runners into `RUNNERS` in `src/main/mcp/tools.ts`, and add the module's deps interface to `ToolDeps`.
5. Pass the service in the tool deps built in `src/main/index.ts`.

| | Definition | Runner |
|---|---|---|
| Crashes and Logs | `crash_analyze`, inside `shared/mcp.ts` | `crashAnalyze` in `mcp/gameTools.ts`, registered through `mcp/dataTools.ts` |
| Keybinds | `keybinds_check`, `keybinds_set` in `shared/mcpKeybindTools.ts` | `mcp/keybindTools.ts` |

Follow the Keybinds layout: one definition file and one runner file per module.

A tool requires an open pack unless its name is in `MCP_PACKLESS_TOOLS`. Throw `ToolRefusal` for a request you decline. A write tool calls the same service method as the UI, inside `deps.transaction`, and records the change with `deps.changes.record`, giving it `drift` and `revert` so the user can undo it. `keybinds_set` is the example.

If the tool replaces something a shell script would otherwise do, add it to `TOOL_ROUTES` in `src/shared/toolRoutes.ts`. See [MCP tools](/talia/interfaces/mcp-tools/).

## 14. Test

Tests are Vitest files under `test/`, run in a node environment. Run `npm run typecheck` and `npm run test` from `app/`.

| Layer | Crashes and Logs | Keybinds |
|---|---|---|
| Core | `test/crashDigest.test.ts` | `test/keybinds.test.ts` |
| Service | `test/crashFiles.test.ts` | covered through `test/mcpKeybinds.test.ts` |
| MCP tool | `crash_analyze` cases in `test/mcpGame.test.ts` | `test/mcpKeybinds.test.ts` |
| Real files on a machine | none | `test/corpus/keybinds.test.ts`, skipped unless `TALIA_FIXTURES` is set |

`test/mcpKeybinds.test.ts` is a good starting point for a module that writes. It builds a pack in a temporary folder and uses the real `FileService`, `EditHistory` and `Keybinds`, with stand-ins for the index, the game export and the open workspace. `test/ipc.test.ts` covers the dispatcher itself, and `test/activityBar.test.ts` covers icon arrangement.

## Checklist

1. View id and title in `shared/activityBar.ts`, look in `renderer/src/activity.ts`.
2. Visibility rule in `viewVisible`.
3. Sidebar in `shell/Sidebar.tsx`, editor tab in `shared/resources.ts`, `shell/EditorArea.tsx` and `shell/icons.ts`.
4. Commands in `commands.ts`, menu entries in `shell/menus.ts`.
5. Store, plus any setting in `shared/settings.ts`.
6. Schemas and contract fragment, spread into `shared/ipc.ts`.
7. Handler slice, registered in `main/index.ts`.
8. Core code and service.
9. Worker job in `workers/tasks.ts` for heavy work.
10. Version facts in `versionTables.ts`.
11. Logging on every failure path.
12. Writes through `FileService`, inside a history transaction.
13. MCP definitions, runners and deps.
14. Tests, then type check.
