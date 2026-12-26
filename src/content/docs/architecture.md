---
title: Architecture
description: How TALIA is put together, from its processes and IPC boundary to its safety guards, data pipelines, MCP server and companion mod.
sidebar:
  order: 3
---

TALIA is an Electron app written in TypeScript with a React renderer. This page describes the parts of `app/` and how they talk to each other. To add a feature on top of them, read [Adding a module](/talia/adding-a-module/).

## Processes and folders

```text
  main process (app/src/main)
    |-- services, IPC handlers, MCP server
    |-- worker threads ........ jar scans, indexing, icons, checks
    |-- pty child processes ... embedded terminal (node-pty)
    |
    |  invoke and events, through the preload script
    v
  renderer (app/src/renderer)    React shell, views, editors

  outside the app:
    MCP bridge process  -> named pipe or socket -> main
    game with companion <- files and a loopback socket -> main
```

The main process owns the file system, the game, the network and every service. `app/src/main/index.ts` builds the services, wires their dependencies, binds IPC and creates the window.

The window runs with `contextIsolation` on, `nodeIntegration` off and `sandbox` on. New windows are denied (`http` and `https` links open in the system browser) and navigation is blocked. Images such as item icons reach the renderer through the app's own `talia:` protocol (`app/src/main/services/taliaProtocol.ts`).

Each TALIA window is its own main process with its own Chromium profile. A registry under the data root tracks which window holds which pack (`app/src/main/services/windows.ts`).

The terminal is hosted in the main process. `TerminalHost` (`app/src/main/terminal/terminalHost.ts`) starts each shell through `node-pty` and sends output to the renderer as `terminal.data` events.

| Folder | What it holds |
|---|---|
| `app/src/main/core` | Domain code: NBT, regions, jars, the pack index, tags, recipes, loot, quests, rendering, worldgen, version tables and more |
| `app/src/main/services` | Stateful services that use `core` and are shared by IPC handlers and MCP tools |
| `app/src/main/ipc` | The dispatcher, the Electron binding and one handler file per area |
| `app/src/main/mcp` | The MCP server, protocol, tool runners, CLI adapters and the stdio bridge |
| `app/src/main/workers` | The worker pool, its message protocol and the task table |
| `app/src/main/logging` | The logger, the log files and secret redaction |
| `app/src/main/storage` | The SQLite schema of the pack index |
| `app/src/main/terminal` | The pty host, console process inspection and WSL distributions |
| `app/src/preload` | The one bridge between renderer and main |
| `app/src/renderer` | React shell, views, editors and theme |
| `app/src/shared` | zod schemas and types used on both sides: IPC, events, MCP, settings |
| `app/rules` | Rule data: quest style, KubeJS diagnostics, GuideMe rules, texture standards, report guide |
| `app/schemas` | Generator schemas per version profile, plus worldgen tuning |
| `app/presets` | Built-in preset sources |
| `app/tools` | Adapters for external programs (Aseprite, Blockbench, a configured texture linter) |
| `app/companion` | The companion mod and its build script |
| `app/test` | Unit tests and fixtures |

## The IPC boundary

All requests from the renderer go through one Electron channel, `talia:invoke`, and all events from main come back on `talia:event` (`app/src/shared/wire.ts`). Logical channel names such as `files.write` travel inside them.

A channel is declared as an input and output schema in a contract file under `app/src/shared/ipc/`:

```ts
'files.write': {
  input: z.object({ path: z.string().min(1), text: z.string(), bom: z.boolean(), expectedMtime: z.number().nullable() }),
  output: writeResultSchema
},
```

`app/src/shared/ipc.ts` spreads every contract into `ipcContract`. The types `IpcChannel`, `IpcInput` and `IpcOutput` are derived from it, so a handler or a caller that disagrees with a schema fails the type check. [IPC channels](/talia/interfaces/ipc-channels/) lists them.

On the main side, each file in `app/src/main/ipc/handlers/` returns a slice of the handler table for its prefixes. `index.ts` spreads the slices into `createDispatcher`, and `bindIpc` registers the dispatcher with `ipcMain.handle`.

For every call the dispatcher does this:

1. Rejects an unknown channel (`unknown_channel`).
2. Parses the input with the channel's schema (`invalid_input`).
3. Runs the handler and turns a thrown error into `failed`.
4. Parses the output with the channel's schema (`invalid_output`).

The preload script exposes `window.talia` with `invoke`, `on` and `pathForFile`. A failed result becomes a thrown `Error` there. Renderer code normally calls the `invoke` and `on` wrappers in `app/src/renderer/src/api.ts`.

Events are declared in `eventContract` (`app/src/shared/events.ts`), one schema per event name. The `emit` function in `index.ts` drops and logs a payload that fails its schema, and sends a valid one to every window of that process.

## Workers

`WorkerPool` (`app/src/main/workers/pool.ts`) runs jobs on Node worker threads. The main process creates two pools from the same entry script: a general one with one thread fewer than the machine's parallelism (at least 1, at most 8), and a single-thread one for process listing, so a slow process query does not wait behind indexing.

A job is a named function in the `tasks` object of `app/src/main/workers/tasks.ts`. Callers run it with `pool.run(name, input, options)`, and the name and input are type checked against that object.

| Option | Effect |
|---|---|
| `lane` | Pins a job to one worker, so that worker's caches see the same inputs again |
| `progress` | Receives progress messages the task sends |
| `quietMs` | Stops the worker and fails the job if it sends nothing for that long |
| `stale` | Lets `prune` drop a queued job that is no longer wanted |

Tasks cover the pack index and asset catalogue, icon and fluid rendering, crash digests, mod reports, quest checks, tag collection, loot and audit collection, structures, worldgen sampling, file walks and searches, the mod library and script linting. Workers post their log records back to the main process, which writes them.

## The data root

`resolveDataRoot` (`app/src/main/services/dataRoot.ts`) picks one folder for everything TALIA stores about itself. The first match wins:

1. The `--data` launch argument.
2. The `TALIA_DATA_DIR` environment variable.
3. In development, `app/.talia-data`.
4. In a packaged build, the folder named in `data-location.txt` beside the executable.
5. Otherwise `data` beside the executable.

If the folder from step 4 or 5 cannot be written to, TALIA uses a per-user folder (`%LOCALAPPDATA%\TALIA` on Windows).

| Under the data root | Holds |
|---|---|
| `settings.json` | Settings, see [Settings keys](/talia/interfaces/settings-keys/) |
| `logs/` | Log files, with `window-<n>/` for further windows and `clients/` for test clients |
| `workspaces/<hash>/` | Per-pack state: `index.db`, `workspace.json`, `state.json` |
| `recent.json` | Recently opened packs |
| `presets/`, `preset-cache/` | User presets (the folder can be changed in settings) and fetched preset data |
| `themes/` | User themes |
| `library/` | The mod library |
| `worldgen/` | Scratch servers, their game folders and run output |
| `recovery/`, `crashes/` | Unsaved text kept for recovery, and crash reports |
| `overrides/` | Original bytes of files copied out of jars |
| `windows/`, `mcp-endpoints/` | Window registry and MCP discovery files |
| `chromium/`, `github/` | Browser profile, and GitHub token and issue data |

The workspace hash is derived from the normalised pack path. Pack files are not stored here; editors write them in the pack itself.

## Version tables

TALIA supports NeoForge on Minecraft `1.21.1` and `26.1.2`. `app/src/main/core/versionTables.ts` holds one `VersionProfile` per version in `versionTables`, listed in `PROFILE_IDS`.

A profile holds what differs between versions: data folder names, log paths, pack formats, worldgen codec ranges and type keys, recipe and ingredient shapes, condition ids, item model rules, quest file layout and language layout, world folder layout, trial spawner and GeckoLib details, command and keybind facts, and economy facts.

The project conventions require features to read these from the profile instead of testing the version themselves. A new version is a new column.

`profileFor` returns `null` for any other version or loader, and the index then reports the pack as editor-only. `unmeasuredFacts` lists cells not yet confirmed against a real instance, so features can mark them as guessed.

## Logging

Main, worker and core code logs through `createLogger(scope)` (`app/src/main/logging/log.ts`). The renderer uses `uiLog` (`app/src/renderer/src/log.ts`), which sends records over the `log.write` channel.

| File | Receives | Rotates at |
|---|---|---|
| `debug.log` | Records at or above the configured level (`debug`, `info`, `warn`, `error`), never `trace` | 5 MB |
| `dev.log` | Every record including `trace`, only in developer mode | 20 MB |

Both keep three rotated files. Context values are made safe and cut to size before they are written.

With tracing on, the dispatcher traces each IPC call with its input, result and duration, and the pool traces each job's start and end. A few channels are left out of the trace (`UNTRACED_CHANNELS` in `app/src/shared/ipc.ts`): log writes, recovery stashes, terminal input and resizing, and the GitHub token. Input and output are passed through secret redaction first. UI actions are traced by hand with `uiLog.trace`.

## Safety guards

### Workspace file writes

`FileService` (`app/src/main/services/files.ts`) is the common write path for pack files. Its `write`, `writeBytes`, `create`, `rename`, `remove` and `trash` methods all refuse first when:

- the path is outside the open pack, including through a link that leads elsewhere;
- the workspace is read-only;
- the path is in a live folder and the game state does not allow it.

A few places are writable regardless: the settings file, the themes folder, the presets folder, and outside files the user has previewed and then unlocked.

Saves can carry the modification time seen when the file was opened, and a file changed since then is refused as a conflict. `writeBytes` writes a temporary file and renames it over the target.

A workspace is read-only when the user marks it, or when the pack sits inside a read-only folder named by the pack convention (`app/src/main/services/workspaces.ts`). The companion installer writes outside `FileService` and checks it itself.

### Running game

`app/src/main/core/instances/gameGuard.ts` decides whether the game is running. It reports it as running when a world's `session.lock` is held, or a Java process was started with the instance folder in its command line. With Java running but no such match, on Windows it also checks whether `logs/latest.log` is held open. A probe that fails is logged.

| Folder | Refused when |
|---|---|
| `config/ftbquests` | A singleplayer world of the instance is open, unless the write is part of a quest sync through the companion |
| `config/collapsiblegroups` | The game is running |
| `saves` | The game is running |

### Jar contents

TALIA never writes into a jar. The way to change a jar's file is to copy that single file into the pack (`app/src/main/services/overrides.ts`, "Override in pack" in the UI). Only files under `data/` and `assets/` qualify, and the target must stay inside the pack. The copy, and any `pack.mcmeta` it needs, goes through `FileService`, and `overrides.json` in the pack's data folder records the mod, version and hash it came from. Saving an edit made to a jar file uses the same path.

### Deletes

Deleting from the file tree (`files.trash`) moves the file or folder to the system recycle bin. Some module writers remove files outright through `FileService.remove`, which applies the same refusals and records the step in edit history so it can be undone.

## Index and data pipelines

| Stage | What happens | Where |
|---|---|---|
| Jar reading | TALIA's own zip reader, including nested jars. File handles are released when idle | `core/jar`, `services/jarFiles.ts` |
| Plan | Lists the vanilla jar, the NeoForge jar, mod jars and pack data folders | `core/index/packIndex.ts` |
| Fingerprint | Source stamps decide whether the stored index is current | `core/index/sourceStamps.ts` |
| Index | A worker scans sources and saves items, names, lang, recipes, tags and mods to SQLite | `core/index/packIndex.ts`, `indexStore.ts`, `storage/indexDb.ts` |
| Assets and icons | Catalogues asset paths, then renders the icons that need it and stores the PNGs in the index | `core/index/assetCatalog.ts`, `core/render` |
| Tags | Collects tag layers from every source and resolves members and their origin | `core/tags` |
| Recipes | Shapes, grids, flow, conflicts and removals | `core/recipes` |

Paths in the table are under `app/src/main`. `PackIntel` (`services/packIntel.ts`) drives the build and reports it through `index.status` events. A later run reuses stored scans for sources that did not change. The build embeds a hash of the `core`, `storage` and `workers` sources, so an index made by different pipeline code is rebuilt. The database schema is versioned by the migration list in `indexDb.ts`.

## MCP server

The MCP server is part of AI integration, which is off on a fresh install. `AiIntegration.apply` (`app/src/main/services/aiIntegration.ts`) starts it only when the setting is on and a token exists. Turning integration on generates the token.

The server (`app/src/main/mcp/server.ts`) answers JSON-RPC over HTTP `POST` on `/mcp`, and every request needs the bearer token. It always listens on a named pipe (a socket file outside Windows). A TCP listener on `127.0.0.1` is added only if the user turns on the local HTTP server, and it also checks the `Host` and `Origin` headers.

CLIs that speak stdio run a bridge (`app/src/main/mcp/bridge.ts`) on TALIA's own executable, which forwards each line to a running window over the pipe. Each window publishes an endpoint file under `mcp-endpoints/` so the bridge can find the window that holds a pack.

Tool names, descriptions and input schemas are declared in `app/src/shared/mcp*.ts` and merged into `mcpTools`. Runners in `app/src/main/mcp/` are collected in `tools.ts`. They receive the same service instances the IPC handlers use, so a write made through those services passes the same guards. AI integration can also be turned off for a single pack. [MCP tools](/talia/interfaces/mcp-tools/) lists the tools.

## Companion mod

`app/companion` is TALIA's own NeoForge mod, with one Gradle project each for `1.21.1` and `26.1.2` and shared source beside them. `build.mjs` builds both and copies the jars to `app/resources/companion`, where the app installs them from.

`Companion` (`app/src/main/services/companion.ts`) copies the matching jar into the pack's `mods/` folder, updates it before a launch when outdated, and removes it. Install and removal are refused in a read-only workspace or while the game is running.

The app and the mod talk in two ways, both under `local/talia/` in the game folder:

- Exports: TALIA writes `request.json`, the mod runs the export and answers in `result.json`, and TALIA imports the output.
- Live requests: the mod listens on a loopback socket and writes its port and token to `live.json`. TALIA sends one JSON line per request (`app/src/main/services/liveChannel.ts`) and ignores a channel file that names a host other than loopback.

[Live channel](/talia/interfaces/live-channel/) describes the requests and replies.

## Extension hook

A build can include extra code from outside `app/`. When `TALIA_EXTENSIONS` is set at build time, `app/electron.vite.config.ts` points three module aliases at files in the `app` subfolder of the folder it names. Otherwise they resolve to empty stubs inside `app/`.

| Alias | Default stub | Adds |
|---|---|---|
| `@extensions/shared` | `src/shared/extensionContract.ts` | IPC contracts, spread into `ipcContract` |
| `@extensions/main` | `src/main/extensions.ts` | Handlers, built by `extensionHandlers(host)` |
| `@extensions/renderer` | `src/renderer/src/extensions.ts` | Commands, as `extensionCommands` |

The main side receives an `ExtensionHost` with the open pack's root, its read-only reason, the quest book, a way to publish problems, and listeners for pack open, pack close and file changes. See [Extension hook](/talia/interfaces/extension-hook/).
