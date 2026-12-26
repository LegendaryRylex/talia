---
title: IPC channels
description: Every channel between the renderer and the main process, with how to declare, call and handle one.
sidebar:
  order: 2
---

The renderer reaches the main process only through typed channels. There are 419 invoke channels (renderer calls main) and 31 events (main notifies the renderer). Paths on this page are relative to `app/`.

## Declaring a channel

A channel is an entry in a contract object: a name mapped to an input schema and an output schema, both zod. The type of a fragment is `ContractFragment` from `src/shared/ipc/common.ts`.

```ts
type ContractFragment = Record<string, { input: z.ZodType; output: z.ZodType }>
```

Each area has its own fragment in `src/shared/ipc/`, and `src/shared/ipc.ts` spreads them all into `ipcContract`. A channel with no input uses `none` (`z.undefined()`). The build can add channels from a private extension folder, see [the extension hook](/talia/interfaces/extension-hook/); the fragment in this repository (`src/shared/extensionContract.ts`) is empty.

Names are `namespace.action`, for example `files.read`. The namespace is the part before the dot. It doesn't always match the file that declares it: `src/shared/ipc/content.ts` declares several namespaces.

## Calling from the renderer

Use `invoke` from `src/renderer/src/api.ts`. It is typed from the contract, so the input argument and the result follow the channel name, and a channel with no input takes no argument. It also registers the call with the renderer's task lock.

```ts
invoke<C extends IpcChannel>(channel: C, ...args: IpcArgs<C>): Promise<IpcOutput<C>>
```

A failed call rejects with a message of the form `<channel> <code>: <message>`. The codes are `unknown_channel`, `invalid_input`, `invalid_output` and `failed`. `attempt` in the same file runs a call from a UI action, logs a failure, shows a notice and returns `null`.

## Handling in main

Handlers live in `src/main/ipc/handlers/`. Each file exports a function that returns an object keyed by channel name, typed as a `HandlerSlice` of one or more namespaces, and `src/main/index.ts` spreads every slice into `createDispatcher`. The dispatcher's parameter type requires a handler for every channel, so a missing one fails the type check.

The dispatcher (`src/main/ipc/dispatcher.ts`) parses the input against the schema, calls the handler, then parses the result against the output schema. A handler receives parsed input and can return a value or a promise. A throw is logged and returned as `failed`. In developer mode every call is traced, except those in `UNTRACED_CHANNELS` in `src/shared/ipc.ts`.

To add a channel:

1. Add the entry to the fragment in `src/shared/ipc/`. A new fragment file must also be spread into `ipcContract`.
2. Add the handler to the matching slice. A new slice must also be spread in `src/main/index.ts`.
3. Call it with `invoke`.

## Events

Events are declared in `eventContract` in `src/shared/events.ts`, as a name mapped to a payload schema. Main sends one with `emit(event, payload)`, which checks the payload, drops and logs an invalid one, and sends it to every open window of the process. The renderer subscribes with `on` from `src/renderer/src/api.ts`, which returns a function that unsubscribes.

```ts
on<E extends EventName>(event: E, listener: (payload: EventPayload<E>) => void): () => void
```

Underneath, the preload script (`src/preload/index.ts`) exposes `window.talia` and carries all of this over two Electron channels named in `src/shared/wire.ts`: one for invokes and one for events.

## Channels by namespace

A name can be both an invoke channel and an event, such as `index.status`; it then has two rows. Purposes are short summaries. The schemas in the declaring file are the exact contract.


### agentChanges

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `agentChanges.list` | invoke | List changes made through MCP tools | `src/shared/ipc/agentChanges.ts` |
| `agentChanges.keep` | invoke | Keep one change and return the remaining list | `src/shared/ipc/agentChanges.ts` |
| `agentChanges.revert` | invoke | Revert one change, with a `force` flag | `src/shared/ipc/agentChanges.ts` |
| `agentChanges.changed` | event | The list of MCP tool changes changed | `src/shared/events.ts` |

### ai

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `ai.status` | invoke | AI integration status | `src/shared/ipc/ai.ts` |
| `ai.detect` | invoke | Detect CLIs again and return the status | `src/shared/ipc/ai.ts` |
| `ai.enable` | invoke | Turn AI integration on, with or without HTTP | `src/shared/ipc/ai.ts` |
| `ai.disable` | invoke | Turn AI integration off | `src/shared/ipc/ai.ts` |
| `ai.preview` | invoke | Preview what registering a CLI would do | `src/shared/ipc/ai.ts` |
| `ai.register` | invoke | Register the MCP server with a CLI | `src/shared/ipc/ai.ts` |
| `ai.unregister` | invoke | Remove a CLI registration | `src/shared/ipc/ai.ts` |
| `ai.calls` | invoke | List MCP calls | `src/shared/ipc/ai.ts` |
| `ai.workspaceOff` | invoke | Turn AI off for the open workspace | `src/shared/ipc/ai.ts` |
| `ai.drive` | invoke | Set whether AI may drive the game for this workspace | `src/shared/ipc/ai.ts` |
| `ai.scratch` | invoke | Set whether AI may run the scratch server for this workspace | `src/shared/ipc/ai.ts` |
| `ai.liveClients` | invoke | List running game clients | `src/shared/ipc/ai.ts` |
| `ai.gameDrive` | invoke | Set whether one running game may be driven | `src/shared/ipc/ai.ts` |

### analysis

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `analysis.lootTables` | invoke | List loot tables | `src/shared/ipc/loot.ts` |
| `analysis.lootTableAt` | invoke | Loot table id behind a URI | `src/shared/ipc/loot.ts` |
| `analysis.lootItemTables` | invoke | Tables that mention a query | `src/shared/ipc/loot.ts` |
| `analysis.lootOdds` | invoke | Odds of one table | `src/shared/ipc/loot.ts` |
| `analysis.lootScope` | invoke | What the loot analysis covers | `src/shared/ipc/loot.ts` |
| `analysis.lootView` | invoke | Table view with pending edit operations applied | `src/shared/ipc/loot.ts` |
| `analysis.lootSolve` | invoke | Solve for a value that reaches a target | `src/shared/ipc/loot.ts` |
| `analysis.lootEntries` | invoke | Entry JSON for chosen slots | `src/shared/ipc/loot.ts` |
| `analysis.lootCompare` | invoke | Compare one or two sides | `src/shared/ipc/loot.ts` |
| `analysis.lootRoll` | invoke | Simulate rolls | `src/shared/ipc/loot.ts` |
| `analysis.lootApply` | invoke | Save the edit operations | `src/shared/ipc/loot.ts` |
| `analysis.tag` | invoke | Describe a tag | `src/shared/ipc/pack.ts` |
| `analysis.shownTagMembers` | invoke | Members of a tag as shown to the user | `src/shared/ipc/pack.ts` |
| `analysis.recipeLayouts` | invoke | Recipe type drawings for recipe ids | `src/shared/ipc/pack.ts` |
| `analysis.recipeCaptures` | invoke | Stored recipe captures, optionally capturing new ones | `src/shared/ipc/pack.ts` |
| `analysis.tagProblems` | invoke | Tag problems | `src/shared/ipc/pack.ts` |
| `analysis.recipes` | invoke | Recipes for an item | `src/shared/ipc/pack.ts` |
| `analysis.fluidRecipes` | invoke | Recipes for a fluid | `src/shared/ipc/pack.ts` |
| `analysis.recipesById` | invoke | Recipes by id | `src/shared/ipc/pack.ts` |
| `analysis.recipesOfType` | invoke | Recipes of a type, with a limit | `src/shared/ipc/pack.ts` |
| `analysis.recipeConflicts` | invoke | Recipe conflict report | `src/shared/ipc/pack.ts` |
| `analysis.progress` | invoke | Progress of the running analysis | `src/shared/ipc/pack.ts` |
| `analysis.ignoreConflictType` | invoke | Ignore or restore a conflict type | `src/shared/ipc/pack.ts` |
| `analysis.removeRecipe` | invoke | Remove a recipe from the pack | `src/shared/ipc/pack.ts` |
| `analysis.questItemsWithoutRecipes` | invoke | Quest items that no recipe makes | `src/shared/ipc/pack.ts` |
| `analysis.progress` | event | Analysis progress, null when idle | `src/shared/events.ts` |

### app

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `app.info` | invoke | Versions, folders, log files and startup errors | `src/shared/ipc/core.ts` |
| `app.restart` | invoke | Restart the app, reopening the workspace | `src/shared/ipc/core.ts` |

### appCrash

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `appCrash.report` | invoke | Record a renderer crash report | `src/shared/ipc/appCrash.ts` |
| `appCrash.previous` | invoke | Take the crashes recorded since the last start | `src/shared/ipc/appCrash.ts` |
| `appCrash.read` | invoke | Read one crash file | `src/shared/ipc/appCrash.ts` |
| `appCrash.reveal` | invoke | Open the crash folder | `src/shared/ipc/appCrash.ts` |
| `appCrash.reload` | invoke | Preserve unsaved text and reload the window | `src/shared/ipc/appCrash.ts` |
| `appCrash.test` | invoke | Trigger a test crash (developer mode only) | `src/shared/ipc/appCrash.ts` |

### builders

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `builders.stores` | invoke | Read the generator, command and spawner drafts and presets together | `src/shared/ipc/builders.ts` |
| `builders.presetPlaces` | invoke | Say whether a preset can be saved into the pack | `src/shared/ipc/builders.ts` |

### commands

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `commands.status` | invoke | Command data status | `src/shared/ipc/commands.ts` |
| `commands.languages` | invoke | List available languages for names | `src/shared/ipc/commands.ts` |
| `commands.prepare` | invoke | Build command data from the game jar if needed | `src/shared/ipc/commands.ts` |
| `commands.analyze` | invoke | Analyse a command line at a cursor position | `src/shared/ipc/commands.ts` |
| `commands.drafts` | invoke | List command drafts | `src/shared/ipc/commands.ts` |
| `commands.saveDraft` | invoke | Save the draft line for a command target | `src/shared/ipc/commands.ts` |
| `commands.deleteDraft` | invoke | Delete a command draft | `src/shared/ipc/commands.ts` |
| `commands.presets` | invoke | List command presets | `src/shared/ipc/commands.ts` |
| `commands.remember` | invoke | Add a value to a recent-values list | `src/shared/ipc/commands.ts` |
| `commands.savePreset` | invoke | Save a command preset | `src/shared/ipc/commands.ts` |
| `commands.readStack` | invoke | Parse item stack text into a form | `src/shared/ipc/commands.ts` |
| `commands.writeStack` | invoke | Print an item stack form as text | `src/shared/ipc/commands.ts` |
| `commands.rewardStack` | invoke | Turn stack text into a reward item (id and components) | `src/shared/ipc/commands.ts` |
| `commands.stackOutputs` | invoke | Print a stack as SNBT and, with KubeJS, as a KubeJS item | `src/shared/ipc/commands.ts` |
| `commands.newComponent` | invoke | Create a blank entry for a component key | `src/shared/ipc/commands.ts` |
| `commands.components` | invoke | List the component catalogue | `src/shared/ipc/commands.ts` |
| `commands.readNbt` | invoke | Parse NBT text into a form | `src/shared/ipc/commands.ts` |
| `commands.writeNbt` | invoke | Print an NBT form as text | `src/shared/ipc/commands.ts` |
| `commands.setNbtPaths` | invoke | Set values at paths inside NBT text | `src/shared/ipc/commands.ts` |
| `commands.newNbtKey` | invoke | Create a blank entry for an NBT key | `src/shared/ipc/commands.ts` |
| `commands.readText` | invoke | Parse a text component into runs | `src/shared/ipc/commands.ts` |
| `commands.writeText` | invoke | Print text runs as a component | `src/shared/ipc/commands.ts` |

### companion

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `companion.status` | invoke | Companion mod status | `src/shared/ipc/game.ts` |
| `companion.install` | invoke | Install the companion mod | `src/shared/ipc/game.ts` |
| `companion.remove` | invoke | Remove the companion mod | `src/shared/ipc/game.ts` |
| `companion.export` | invoke | Request an export from the running game | `src/shared/ipc/game.ts` |
| `companion.importIcons` | invoke | Import icons exported by the game | `src/shared/ipc/game.ts` |
| `companion.status` | event | Companion status changed | `src/shared/events.ts` |

### contentSync

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `contentSync.availability` | invoke | Whether content sync can run | `src/shared/ipc/overrides.ts` |
| `contentSync.plan` | invoke | Plan a sync | `src/shared/ipc/overrides.ts` |
| `contentSync.diff` | invoke | Diff of one planned item | `src/shared/ipc/overrides.ts` |
| `contentSync.apply` | invoke | Apply the sync | `src/shared/ipc/overrides.ts` |

### convention

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `convention.inspect` | invoke | Status of a pack convention file | `src/shared/ipc/core.ts` |
| `convention.starter` | invoke | Write a starter convention file | `src/shared/ipc/core.ts` |

### crash

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `crash.list` | invoke | Crash and log files of the open pack | `src/shared/ipc/pack.ts` |
| `crash.newest` | invoke | Newest crash across instances | `src/shared/ipc/pack.ts` |
| `crash.triage` | invoke | Analyse one file in a worker | `src/shared/ipc/pack.ts` |

### dataFolder

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `dataFolder.status` | invoke | Data folder status | `src/shared/ipc/core.ts` |
| `dataFolder.check` | invoke | Check a target folder for a data move | `src/shared/ipc/core.ts` |
| `dataFolder.start` | invoke | Start moving the data folder | `src/shared/ipc/core.ts` |
| `dataFolder.cancel` | invoke | Cancel a data move | `src/shared/ipc/core.ts` |
| `dataFolder.dismissNotice` | invoke | Dismiss the data move notice | `src/shared/ipc/core.ts` |
| `dataFolder.move` | event | Progress of a data folder move | `src/shared/events.ts` |

### dialog

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `dialog.confirm` | invoke | Show a message box with buttons | `src/shared/ipc/desktop.ts` |
| `dialog.openFile` | invoke | File picker | `src/shared/ipc/desktop.ts` |
| `dialog.openFolder` | invoke | Folder picker | `src/shared/ipc/desktop.ts` |
| `dialog.saveFile` | invoke | Save-file picker | `src/shared/ipc/desktop.ts` |

### echoes

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `echoes.list` | invoke | List echoes | `src/shared/ipc/content.ts` |
| `echoes.stageSources` | invoke | Where the given stages are granted | `src/shared/ipc/content.ts` |
| `echoes.soundFile` | invoke | File behind a sound id | `src/shared/ipc/content.ts` |

### editor

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `editor.report` | invoke | Report the editor state to main | `src/shared/ipc/issues.ts` |
| `editor.open` | event | Ask the renderer to open a file at a line | `src/shared/events.ts` |
| `editor.reveal` | event | Ask the renderer to reveal a path | `src/shared/events.ts` |

### entities

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `entities.view` | invoke | Data to draw an entity | `src/shared/ipc/game.ts` |
| `entities.portraits` | invoke | Portraits for a list of entities | `src/shared/ipc/game.ts` |

### files

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `files.list` | invoke | List one folder | `src/shared/ipc/files.ts` |
| `files.walk` | invoke | Walk a folder tree in a worker | `src/shared/ipc/files.ts` |
| `files.read` | invoke | Read a file by URI | `src/shared/ipc/files.ts` |
| `files.write` | invoke | Write a text file, checked against `expectedMtime` | `src/shared/ipc/files.ts` |
| `files.create` | invoke | Create a file or folder | `src/shared/ipc/files.ts` |
| `files.rename` | invoke | Rename or move | `src/shared/ipc/files.ts` |
| `files.trash` | invoke | Move to the recycle bin | `src/shared/ipc/files.ts` |
| `files.reveal` | invoke | Show in the system file manager | `src/shared/ipc/files.ts` |
| `files.mtime` | invoke | Modification time of a file | `src/shared/ipc/files.ts` |
| `files.preview` | invoke | Preview a path outside the pack (file, folder or missing) | `src/shared/ipc/files.ts` |
| `files.outside` | invoke | Whether an outside file is in preview or unlocked | `src/shared/ipc/files.ts` |
| `files.unlockOutside` | invoke | Unlock an outside file for editing | `src/shared/ipc/files.ts` |
| `files.copyIntoPack` | invoke | Copy a file into the open pack | `src/shared/ipc/files.ts` |
| `files.quickList` | invoke | File list for quick open | `src/shared/ipc/files.ts` |
| `files.search` | invoke | Search the pack and optionally jars; hits arrive as `search.results` | `src/shared/ipc/files.ts` |
| `files.searchCancel` | invoke | Cancel the running search | `src/shared/ipc/files.ts` |
| `files.replace` | invoke | Replace across files as one History step | `src/shared/ipc/files.ts` |
| `files.changed` | event | Files changed on disk | `src/shared/events.ts` |

### game

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `game.status` | invoke | Whether the game is running | `src/shared/ipc/workspace.ts` |
| `game.access` | invoke | Game access state for the workspace | `src/shared/ipc/workspace.ts` |
| `game.setAccess` | invoke | Set the game access mode | `src/shared/ipc/workspace.ts` |
| `game.status` | event | Game running state changed | `src/shared/events.ts` |

### generators

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `generators.list` | invoke | List generator schemas | `src/shared/ipc/content.ts` |
| `generators.schema` | invoke | Load one generator schema | `src/shared/ipc/content.ts` |
| `generators.recipeCoverage` | invoke | Recipe types and their generator coverage | `src/shared/ipc/content.ts` |
| `generators.recipeTypeHelp` | invoke | Help text for recipe types | `src/shared/ipc/content.ts` |
| `generators.context` | invoke | Output context for generators | `src/shared/ipc/content.ts` |
| `generators.emit` | invoke | Preview a generator's output | `src/shared/ipc/content.ts` |
| `generators.write` | invoke | Write a generator's output, checked against the preview `stamp` | `src/shared/ipc/content.ts` |
| `generators.pick` | invoke | Search ids for a picker field | `src/shared/ipc/content.ts` |
| `generators.presets` | invoke | List presets of a schema | `src/shared/ipc/content.ts` |
| `generators.loadPreset` | invoke | Load one preset | `src/shared/ipc/content.ts` |
| `generators.savePreset` | invoke | Save a preset | `src/shared/ipc/content.ts` |
| `generators.drafts` | invoke | List generator drafts | `src/shared/ipc/content.ts` |
| `generators.saveDraft` | invoke | Save a generator draft | `src/shared/ipc/content.ts` |
| `generators.deleteDraft` | invoke | Delete a generator draft | `src/shared/ipc/content.ts` |

### git

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `git.status` | invoke | Repository status | `src/shared/ipc/git.ts` |
| `git.picks` | invoke | Read the saved commit selection | `src/shared/ipc/git.ts` |
| `git.setPicks` | invoke | Save the commit selection | `src/shared/ipc/git.ts` |
| `git.stage` | invoke | Stage paths | `src/shared/ipc/git.ts` |
| `git.unstage` | invoke | Unstage paths | `src/shared/ipc/git.ts` |
| `git.commit` | invoke | Commit with a title | `src/shared/ipc/git.ts` |
| `git.pushTarget` | invoke | Where a push would go | `src/shared/ipc/git.ts` |
| `git.fetch` | invoke | Fetch | `src/shared/ipc/git.ts` |
| `git.pullPlan` | invoke | Describe what a pull would bring | `src/shared/ipc/git.ts` |
| `git.pull` | invoke | Pull up to the planned remote head | `src/shared/ipc/git.ts` |
| `git.finishMerge` | invoke | Finish a merge | `src/shared/ipc/git.ts` |
| `git.abortMerge` | invoke | Abort a merge | `src/shared/ipc/git.ts` |
| `git.push` | invoke | Push to the confirmed remote and branch | `src/shared/ipc/git.ts` |
| `git.log` | invoke | Page of commit history | `src/shared/ipc/git.ts` |
| `git.commitDetail` | invoke | Details of one commit | `src/shared/ipc/git.ts` |
| `git.changes` | invoke | Changes between two revisions | `src/shared/ipc/git.ts` |
| `git.show` | invoke | File content at a revision | `src/shared/ipc/git.ts` |
| `git.blame` | invoke | Line blame for the editor text | `src/shared/ipc/git.ts` |
| `git.discard` | invoke | Discard changes to paths | `src/shared/ipc/git.ts` |
| `git.ignore` | invoke | Ignore paths | `src/shared/ipc/git.ts` |
| `git.suggestTitle` | invoke | Suggest a commit title for paths | `src/shared/ipc/git.ts` |
| `git.groupCommit` | invoke | Hand grouped commits to an AI CLI | `src/shared/ipc/git.ts` |
| `git.changed` | event | Repository state changed | `src/shared/events.ts` |

### github

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `github.status` | invoke | GitHub account status | `src/shared/ipc/issues.ts` |
| `github.probe` | invoke | Probe the `gh` command line tool | `src/shared/ipc/issues.ts` |
| `github.connectGh` | invoke | Connect through `gh` | `src/shared/ipc/issues.ts` |
| `github.connectToken` | invoke | Connect with a token | `src/shared/ipc/issues.ts` |
| `github.disconnect` | invoke | Disconnect the account | `src/shared/ipc/issues.ts` |
| `github.changed` | event | The GitHub account or its data changed | `src/shared/events.ts` |

### guideme

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `guideme.check` | invoke | Run guide checks on a page's text | `src/shared/ipc/content.ts` |
| `guideme.pages` | invoke | List the pages of the guide holding a file | `src/shared/ipc/content.ts` |
| `guideme.recipes` | invoke | Look up recipes by recipe or item id | `src/shared/ipc/content.ts` |
| `guideme.presets` | invoke | List guide presets | `src/shared/ipc/content.ts` |
| `guideme.presetFile` | invoke | State of the global presets file | `src/shared/ipc/content.ts` |
| `guideme.detectPreset` | invoke | Detect which versions and mods a preset body needs | `src/shared/ipc/content.ts` |
| `guideme.savePreset` | invoke | Create or update a preset | `src/shared/ipc/content.ts` |
| `guideme.deletePreset` | invoke | Delete a preset | `src/shared/ipc/content.ts` |
| `guideme.importSnippets` | invoke | Import a snippets file as presets | `src/shared/ipc/content.ts` |
| `guideme.guides` | invoke | List guides | `src/shared/ipc/content.ts` |
| `guideme.editInPack` | invoke | Open a jar page as a pack copy | `src/shared/ipc/content.ts` |
| `guideme.newPage` | invoke | Create a page in a guide folder | `src/shared/ipc/content.ts` |
| `guideme.looks` | invoke | Version-dependent preview measurements | `src/shared/ipc/content.ts` |
| `guideme.addons` | invoke | Add-on data for a page | `src/shared/ipc/content.ts` |
| `guideme.asset` | invoke | Resolve a guide asset | `src/shared/ipc/content.ts` |
| `guideme.themes` | invoke | List guide themes | `src/shared/ipc/content.ts` |
| `guideme.createTheme` | invoke | Create a theme file | `src/shared/ipc/content.ts` |
| `guideme.pageUri` | invoke | URI of a page in a guide | `src/shared/ipc/content.ts` |
| `guideme.create` | invoke | Create a new guide | `src/shared/ipc/content.ts` |
| `guideme.scene` | invoke | Render a guide scene | `src/shared/ipc/content.ts` |

### history

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `history.state` | invoke | Undo and redo state | `src/shared/ipc/files.ts` |
| `history.undo` | invoke | Undo one step | `src/shared/ipc/files.ts` |
| `history.redo` | invoke | Redo one step | `src/shared/ipc/files.ts` |
| `history.changed` | event | Undo and redo state changed | `src/shared/events.ts` |

### imagery

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `imagery.target` | invoke | Resolve where a quest image is saved | `src/shared/ipc/quests.ts` |
| `imagery.preview` | invoke | Preview a quest image | `src/shared/ipc/quests.ts` |
| `imagery.save` | invoke | Save a quest image | `src/shared/ipc/quests.ts` |
| `imagery.pickImage` | invoke | Pick an image file | `src/shared/ipc/quests.ts` |

### index

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `index.status` | invoke | Index status | `src/shared/ipc/pack.ts` |
| `index.rebuild` | invoke | Rebuild the index, fully or incrementally | `src/shared/ipc/pack.ts` |
| `index.items` | invoke | All items | `src/shared/ipc/pack.ts` |
| `index.item` | invoke | One item | `src/shared/ipc/pack.ts` |
| `index.fluids` | invoke | All fluids | `src/shared/ipc/pack.ts` |
| `index.fluid` | invoke | One fluid | `src/shared/ipc/pack.ts` |
| `index.tags` | invoke | All tags | `src/shared/ipc/pack.ts` |
| `index.tagMembers` | invoke | Members of a tag | `src/shared/ipc/pack.ts` |
| `index.shownTagMembers` | invoke | Item or fluid tag members as shown to the user | `src/shared/ipc/pack.ts` |
| `index.lang` | invoke | Lang rows by prefix | `src/shared/ipc/pack.ts` |
| `index.langValue` | invoke | One lang key | `src/shared/ipc/pack.ts` |
| `index.assets` | invoke | Assets by prefix | `src/shared/ipc/pack.ts` |
| `index.locate` | invoke | Index URI for a path | `src/shared/ipc/pack.ts` |
| `index.recipe` | invoke | One recipe file | `src/shared/ipc/pack.ts` |
| `index.recipeTypes` | invoke | Recipe types | `src/shared/ipc/pack.ts` |
| `index.mods` | invoke | Mod ids | `src/shared/ipc/pack.ts` |
| `index.status` | event | Index status changed | `src/shared/events.ts` |

### instances

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `instances.discover` | invoke | Find instances on this machine | `src/shared/ipc/core.ts` |
| `instances.detect` | invoke | Detect the instance at a path | `src/shared/ipc/core.ts` |
| `instances.launcherFolders` | invoke | List launcher folders found | `src/shared/ipc/core.ts` |

### issues

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `issues.trackers` | invoke | List trackers | `src/shared/ipc/issues.ts` |
| `issues.repoChoices` | invoke | List repositories that can be tracked | `src/shared/ipc/issues.ts` |
| `issues.status` | invoke | Sync status | `src/shared/ipc/issues.ts` |
| `issues.sync` | invoke | Sync issues | `src/shared/ipc/issues.ts` |
| `issues.list` | invoke | List issues matching a filter | `src/shared/ipc/issues.ts` |
| `issues.detail` | invoke | One issue with its thread | `src/shared/ipc/issues.ts` |
| `issues.refresh` | invoke | Refetch one issue | `src/shared/ipc/issues.ts` |
| `issues.edit` | invoke | Change an issue row | `src/shared/ipc/issues.ts` |
| `issues.addReport` | invoke | Add a new report | `src/shared/ipc/issues.ts` |
| `issues.packs` | invoke | Packs per tracker | `src/shared/ipc/issues.ts` |
| `issues.pin` | invoke | Pin a tracker label to an instance | `src/shared/ipc/issues.ts` |
| `issues.packSuggestions` | invoke | Suggest pack labels | `src/shared/ipc/issues.ts` |
| `issues.usePackLabels` | invoke | Use a label prefix to mark packs | `src/shared/ipc/issues.ts` |
| `issues.preview` | invoke | Preview a write to GitHub | `src/shared/ipc/issues.ts` |
| `issues.write` | invoke | Send the previewed write | `src/shared/ipc/issues.ts` |
| `issues.import` | invoke | Import issue rows from a file | `src/shared/ipc/issues.ts` |
| `issues.sidebar` | invoke | Report the sidebar filter to main | `src/shared/ipc/issues.ts` |
| `issues.status` | event | Issue sync status changed | `src/shared/events.ts` |
| `issues.row` | event | One issue row changed | `src/shared/events.ts` |
| `issues.changed` | event | Several issues changed, by key | `src/shared/events.ts` |

### keybinds

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `keybinds.state` | invoke | Keybind rows and conflicts | `src/shared/ipc/keybinds.ts` |
| `keybinds.pick` | invoke | Pick which mod's defaults file to write | `src/shared/ipc/keybinds.ts` |
| `keybinds.set` | invoke | Set, unbind or reset a binding | `src/shared/ipc/keybinds.ts` |
| `keybinds.ignore` | invoke | Ignore or restore a conflict pair | `src/shared/ipc/keybinds.ts` |

### library

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `library.status` | invoke | Mod Library status for a profile | `src/shared/ipc/library.ts` |
| `library.build` | invoke | Start a library build in the background | `src/shared/ipc/library.ts` |
| `library.skipped` | invoke | Jars the build skipped | `src/shared/ipc/library.ts` |
| `library.mods` | invoke | List library mods | `src/shared/ipc/library.ts` |
| `library.mod` | invoke | Details of one mod | `src/shared/ipc/library.ts` |
| `library.search` | invoke | Search the library | `src/shared/ipc/library.ts` |
| `library.extract` | invoke | Extract a mod and return the folder | `src/shared/ipc/library.ts` |
| `library.classes` | invoke | List a mod's classes | `src/shared/ipc/library.ts` |
| `library.findClasses` | invoke | Search classes | `src/shared/ipc/library.ts` |
| `library.classView` | invoke | View one class | `src/shared/ipc/library.ts` |
| `library.decompile` | invoke | Decompile a mod or one class | `src/shared/ipc/library.ts` |
| `library.decompiler` | invoke | Decompiler status | `src/shared/ipc/library.ts` |
| `library.downloadDecompiler` | invoke | Download the decompiler | `src/shared/ipc/library.ts` |
| `library.status` | event | Library build status changed | `src/shared/events.ts` |

### lint

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `lint.text` | invoke | Lint a file's text | `src/shared/ipc/tooling.ts` |

### log

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `log.write` | invoke | Write a renderer log record | `src/shared/ipc/core.ts` |

### logs

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `logs.reveal` | invoke | Open the log folder | `src/shared/ipc/core.ts` |

### markdown

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `markdown.parse` | invoke | Parse markdown into a tree | `src/shared/ipc/content.ts` |

### mcp

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `mcp.call` | event | An MCP tool call was recorded | `src/shared/events.ts` |

### models

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `models.view` | invoke | Data to draw a model | `src/shared/ipc/game.ts` |

### mods

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `mods.report` | invoke | Mod report, optionally refreshed | `src/shared/ipc/pack.ts` |

### nbt

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `nbt.open` | invoke | Open an NBT document | `src/shared/ipc/nbt.ts` |
| `nbt.save` | invoke | Save an NBT file | `src/shared/ipc/nbt.ts` |
| `nbt.saveCopy` | invoke | Save an edited jar NBT file as a pack override | `src/shared/ipc/nbt.ts` |
| `nbt.print` | invoke | Print a tree as SNBT | `src/shared/ipc/nbt.ts` |
| `nbt.parse` | invoke | Parse SNBT | `src/shared/ipc/nbt.ts` |

### overrides

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `overrides.plan` | invoke | Preview overriding a jar file in the pack | `src/shared/ipc/overrides.ts` |
| `overrides.apply` | invoke | Write the override | `src/shared/ipc/overrides.ts` |
| `overrides.save` | invoke | Save edited text of a jar file as an override | `src/shared/ipc/overrides.ts` |
| `overrides.list` | invoke | List recorded overrides | `src/shared/ipc/overrides.ts` |
| `overrides.three` | invoke | Three-way view of one override | `src/shared/ipc/overrides.ts` |
| `overrides.resolve` | invoke | Resolve an override with an action | `src/shared/ipc/overrides.ts` |
| `overrides.adopt` | invoke | Record existing files as overrides | `src/shared/ipc/overrides.ts` |
| `overrides.original` | invoke | Original of an overriding file | `src/shared/ipc/overrides.ts` |
| `overrides.compare` | invoke | Compare an override with its original | `src/shared/ipc/overrides.ts` |

### pack

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `pack.launch` | invoke | Launch the pack, shared or private | `src/shared/ipc/workspace.ts` |
| `pack.testWorld` | invoke | Open a test world | `src/shared/ipc/workspace.ts` |

### problems

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `problems.all` | invoke | All problems by file | `src/shared/ipc/tooling.ts` |
| `problems.ignores` | invoke | Hidden problems and rules | `src/shared/ipc/tooling.ts` |
| `problems.setIgnored` | invoke | Hide or show a problem or rule | `src/shared/ipc/tooling.ts` |
| `problems.refresh` | invoke | Recompute problems | `src/shared/ipc/tooling.ts` |
| `problems.file` | event | Problems of one file changed | `src/shared/events.ts` |
| `problems.ignores` | event | Hidden problems changed | `src/shared/events.ts` |

### quests

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `quests.book` | invoke | The loaded quest book | `src/shared/ipc/quests.ts` |
| `quests.findings` | invoke | Quest check findings | `src/shared/ipc/quests.ts` |
| `quests.recheck` | invoke | Run the checks again | `src/shared/ipc/quests.ts` |
| `quests.theme` | invoke | Quest theme information | `src/shared/ipc/quests.ts` |
| `quests.createTheme` | invoke | Create the quest theme | `src/shared/ipc/quests.ts` |
| `quests.rules` | invoke | Catalogue of quest rules | `src/shared/ipc/quests.ts` |
| `quests.rewardTables` | invoke | Reward tables with pending operations applied | `src/shared/ipc/quests.ts` |
| `quests.rewardTablesApply` | invoke | Save reward table operations | `src/shared/ipc/quests.ts` |
| `quests.rewardTableTitleToLang` | invoke | Move a reward table title into lang | `src/shared/ipc/quests.ts` |
| `quests.edit` | invoke | Quest book view with pending operations applied | `src/shared/ipc/quests.ts` |
| `quests.inspect` | invoke | Fields of one object or the book | `src/shared/ipc/quests.ts` |
| `quests.dialect` | invoke | Quest and text format of the current version | `src/shared/ipc/quests.ts` |
| `quests.portSources` | invoke | Recent packs that quests can be compared with | `src/shared/ipc/quests.ts` |
| `quests.portCheck` | invoke | Report on porting quests from a source | `src/shared/ipc/quests.ts` |
| `quests.openInGame` | invoke | Open a quest in the running game | `src/shared/ipc/quests.ts` |
| `quests.editApply` | invoke | Save quest operations, checked against `stamp` | `src/shared/ipc/quests.ts` |
| `quests.changed` | event | Quest book or findings changed | `src/shared/events.ts` |

### recipeDrafts

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `recipeDrafts.list` | invoke | List recipe builder drafts | `src/shared/ipc/pack.ts` |
| `recipeDrafts.plan` | invoke | Preview writing a draft into the pack | `src/shared/ipc/pack.ts` |
| `recipeDrafts.accept` | invoke | Write a draft, checked against the plan `stamp` | `src/shared/ipc/pack.ts` |
| `recipeDrafts.discard` | invoke | Discard a draft | `src/shared/ipc/pack.ts` |
| `recipeDrafts.changed` | event | Draft count changed | `src/shared/events.ts` |

### recovery

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `recovery.stash` | invoke | Hold the unsaved documents of a workspace in main | `src/shared/ipc/appCrash.ts` |
| `recovery.hold` | invoke | Return unsaved documents kept from a crash | `src/shared/ipc/appCrash.ts` |
| `recovery.settle` | invoke | Delete the kept documents of a workspace | `src/shared/ipc/appCrash.ts` |

### region

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `region.open` | invoke | Summary of a region file | `src/shared/ipc/nbt.ts` |
| `region.chunk` | invoke | Read one chunk | `src/shared/ipc/nbt.ts` |
| `region.saveChunk` | invoke | Save one chunk | `src/shared/ipc/nbt.ts` |
| `region.summary` | invoke | Summary of one chunk | `src/shared/ipc/nbt.ts` |

### release

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `release.state` | invoke | Version and changelog state | `src/shared/ipc/release.ts` |
| `release.plan` | invoke | Plan a version bump | `src/shared/ipc/release.ts` |
| `release.bump` | invoke | Apply a version bump | `src/shared/ipc/release.ts` |
| `release.createStub` | invoke | Create a changelog file for a version | `src/shared/ipc/release.ts` |
| `release.setGit` | invoke | Set the workspace's commit and push override | `src/shared/ipc/release.ts` |
| `release.changelogAnchor` | invoke | Point the changelog is compared from | `src/shared/ipc/release.ts` |

### repo

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `repo.info` | invoke | Remote and link information | `src/shared/ipc/git.ts` |
| `repo.link` | invoke | Link or unlink the pack and its GitHub repository | `src/shared/ipc/git.ts` |
| `repo.clone` | invoke | Clone a repository | `src/shared/ipc/git.ts` |

### search

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `search.results` | event | A batch of search hits | `src/shared/events.ts` |

### settings

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `settings.get` | invoke | Read all settings | `src/shared/ipc/core.ts` |
| `settings.set` | invoke | Save all settings and return what was saved | `src/shared/ipc/core.ts` |
| `settings.changed` | event | Settings or session flags changed; read them again | `src/shared/events.ts` |

### setup

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `setup.scan` | invoke | Scan folders during first-run setup | `src/shared/ipc/core.ts` |

### shell

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `shell.openUrl` | invoke | Open an `http` or `https` link in the system browser | `src/shared/ipc/desktop.ts` |

### shops

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `shops.available` | invoke | Whether the Shops tab applies to this pack | `src/shared/ipc/content.ts` |
| `shops.list` | invoke | Shop tree | `src/shared/ipc/content.ts` |
| `shops.open` | invoke | Open one shop file | `src/shared/ipc/content.ts` |
| `shops.save` | invoke | Save edits to a shop, checked against its `stamp` | `src/shared/ipc/content.ts` |
| `shops.blocked` | invoke | Why a shop file cannot be written, or null | `src/shared/ipc/content.ts` |
| `shops.check` | invoke | Check a shop | `src/shared/ipc/content.ts` |
| `shops.create` | invoke | Create a shop | `src/shared/ipc/content.ts` |
| `shops.createBlocked` | invoke | Why a shop cannot be created, or null | `src/shared/ipc/content.ts` |
| `shops.delete` | invoke | Delete a shop file | `src/shared/ipc/content.ts` |
| `shops.ledger` | invoke | Accounts and stock of a world | `src/shared/ipc/content.ts` |
| `shops.settings` | invoke | Read economy settings | `src/shared/ipc/content.ts` |
| `shops.settingsRecipes` | invoke | Recipe ids offered by the economy settings | `src/shared/ipc/content.ts` |
| `shops.saveSettings` | invoke | Save economy settings | `src/shared/ipc/content.ts` |

### skills

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `skills.state` | invoke | Skill categories and sources | `src/shared/ipc/skills.ts` |
| `skills.category` | invoke | One category | `src/shared/ipc/skills.ts` |
| `skills.write` | invoke | Write a category change | `src/shared/ipc/skills.ts` |
| `skills.create` | invoke | Create a category | `src/shared/ipc/skills.ts` |
| `skills.order` | invoke | Reorder categories | `src/shared/ipc/skills.ts` |
| `skills.langFile` | invoke | Set the lang file used by skills | `src/shared/ipc/skills.ts` |
| `skills.reload` | invoke | Reload skills | `src/shared/ipc/skills.ts` |

### spawners

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `spawners.context` | invoke | Data the spawner form needs | `src/shared/ipc/spawners.ts` |
| `spawners.presets` | invoke | List spawner presets | `src/shared/ipc/spawners.ts` |
| `spawners.load` | invoke | Load a preset | `src/shared/ipc/spawners.ts` |
| `spawners.savePreset` | invoke | Save a preset | `src/shared/ipc/spawners.ts` |
| `spawners.drafts` | invoke | List drafts | `src/shared/ipc/spawners.ts` |
| `spawners.saveDraft` | invoke | Save a draft | `src/shared/ipc/spawners.ts` |
| `spawners.deleteDraft` | invoke | Delete a draft | `src/shared/ipc/spawners.ts` |
| `spawners.config` | invoke | Reference for a config id | `src/shared/ipc/spawners.ts` |
| `spawners.outputs` | invoke | Outputs for a spawner | `src/shared/ipc/spawners.ts` |
| `spawners.writeConfig` | invoke | Write a spawner config file | `src/shared/ipc/spawners.ts` |

### storage

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `storage.usage` | invoke | Size of each data store | `src/shared/ipc/core.ts` |
| `storage.clear` | invoke | Clear one store | `src/shared/ipc/core.ts` |
| `storage.free` | invoke | Free space down to the cap | `src/shared/ipc/core.ts` |
| `storage.freed` | event | Data store space was freed | `src/shared/events.ts` |

### structure

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `structure.scene` | invoke | Build the 3D scene of a structure | `src/shared/ipc/nbt.ts` |

### structures

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `structures.list` | invoke | List structures and related files | `src/shared/ipc/nbt.ts` |
| `structures.sample` | invoke | Sample a structure | `src/shared/ipc/nbt.ts` |
| `structures.sampleInfo` | invoke | Last sample report for a path | `src/shared/ipc/nbt.ts` |

### terminal

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `terminal.profiles` | invoke | Terminal profiles | `src/shared/ipc/tooling.ts` |
| `terminal.create` | invoke | Start a terminal | `src/shared/ipc/tooling.ts` |
| `terminal.write` | invoke | Send input | `src/shared/ipc/tooling.ts` |
| `terminal.resize` | invoke | Resize | `src/shared/ipc/tooling.ts` |
| `terminal.clear` | invoke | Clear | `src/shared/ipc/tooling.ts` |
| `terminal.programs` | invoke | Programs running in a terminal | `src/shared/ipc/tooling.ts` |
| `terminal.kill` | invoke | Kill a terminal | `src/shared/ipc/tooling.ts` |
| `terminal.data` | event | Output from a terminal | `src/shared/events.ts` |
| `terminal.exit` | event | A terminal process exited | `src/shared/events.ts` |

### themes

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `themes.list` | invoke | List custom themes | `src/shared/ipc/tooling.ts` |
| `themes.read` | invoke | Read a theme | `src/shared/ipc/tooling.ts` |
| `themes.create` | invoke | Create a theme | `src/shared/ipc/tooling.ts` |
| `themes.rename` | invoke | Rename a theme | `src/shared/ipc/tooling.ts` |
| `themes.trash` | invoke | Move a theme to the recycle bin | `src/shared/ipc/tooling.ts` |
| `themes.changed` | event | Custom themes changed | `src/shared/events.ts` |

### tools

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `tools.available` | invoke | Which external tools are configured | `src/shared/ipc/tooling.ts` |
| `tools.found` | invoke | Tool programs found on this machine | `src/shared/ipc/tooling.ts` |
| `tools.openIn` | invoke | Open a file in Aseprite or Blockbench | `src/shared/ipc/tooling.ts` |
| `tools.lintTexture` | invoke | Run the configured texture linter | `src/shared/ipc/tooling.ts` |

### trading

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `trading.professions` | invoke | List professions | `src/shared/ipc/content.ts` |
| `trading.looks` | invoke | Texture used for the wandering trader | `src/shared/ipc/content.ts` |
| `trading.traders` | invoke | List traders | `src/shared/ipc/content.ts` |
| `trading.kubeProfessions` | invoke | List KubeJS professions | `src/shared/ipc/content.ts` |
| `trading.startOverlay` | invoke | Copy a base profession's textures into the pack for a new profession id | `src/shared/ipc/content.ts` |
| `trading.traderNbt` | invoke | Build a summon command and NBT for a trader | `src/shared/ipc/content.ts` |

### updates

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `updates.check` | invoke | Check for an update | `src/shared/ipc/core.ts` |
| `updates.install` | invoke | Install the found update | `src/shared/ipc/core.ts` |

### window

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `window.command` | invoke | Run a window action | `src/shared/ipc/desktop.ts` |
| `window.titleBar` | invoke | Set the title bar colours | `src/shared/ipc/desktop.ts` |
| `window.zoom` | event | Window zoom changed | `src/shared/events.ts` |

### workspace

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `workspace.open` | invoke | Open a pack in this window | `src/shared/ipc/workspace.ts` |
| `workspace.route` | invoke | Whether a path is open here, elsewhere or nowhere | `src/shared/ipc/workspace.ts` |
| `workspace.openWindow` | invoke | Open a new window | `src/shared/ipc/workspace.ts` |
| `workspace.current` | invoke | The open workspace | `src/shared/ipc/workspace.ts` |
| `workspace.close` | invoke | Close the workspace | `src/shared/ipc/workspace.ts` |
| `workspace.saveState` | invoke | Save workspace UI state | `src/shared/ipc/workspace.ts` |
| `workspace.staged` | invoke | Report unsaved staged edits to main | `src/shared/ipc/workspace.ts` |
| `workspace.setReadOnly` | invoke | Set or clear the read-only override | `src/shared/ipc/workspace.ts` |
| `workspace.recent` | invoke | Recent packs | `src/shared/ipc/workspace.ts` |
| `workspace.forget` | invoke | Remove a recent entry | `src/shared/ipc/workspace.ts` |
| `workspace.pickFolder` | invoke | Pick a pack folder | `src/shared/ipc/workspace.ts` |
| `workspace.openRequest` | event | Ask the renderer to open a pack | `src/shared/events.ts` |

### worldgen

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `worldgen.catalog` | invoke | Worldgen catalogue | `src/shared/ipc/worldgen.ts` |
| `worldgen.render` | invoke | Render a map | `src/shared/ipc/worldgen.ts` |
| `worldgen.cancel` | invoke | Cancel the render | `src/shared/ipc/worldgen.ts` |
| `worldgen.probe` | invoke | Probe one position | `src/shared/ipc/worldgen.ts` |
| `worldgen.worlds` | invoke | World seeds found | `src/shared/ipc/worldgen.ts` |
| `worldgen.editor` | invoke | Editor state of a dimension | `src/shared/ipc/worldgen.ts` |
| `worldgen.draft` | invoke | Change the draft | `src/shared/ipc/worldgen.ts` |
| `worldgen.tune` | invoke | Tune a draft value | `src/shared/ipc/worldgen.ts` |
| `worldgen.discard` | invoke | Discard draft changes | `src/shared/ipc/worldgen.ts` |
| `worldgen.biomeEdit` | invoke | Edit a biome | `src/shared/ipc/worldgen.ts` |
| `worldgen.biomeRevert` | invoke | Revert a biome edit | `src/shared/ipc/worldgen.ts` |
| `worldgen.climateChart` | invoke | Climate chart data | `src/shared/ipc/worldgen.ts` |
| `worldgen.features` | invoke | Features of a dimension | `src/shared/ipc/worldgen.ts` |
| `worldgen.place` | invoke | Compute placements | `src/shared/ipc/worldgen.ts` |
| `worldgen.file` | invoke | Read a worldgen file view | `src/shared/ipc/worldgen.ts` |
| `worldgen.fileDraft` | invoke | Draft a change to a file | `src/shared/ipc/worldgen.ts` |
| `worldgen.fileJson` | invoke | Draft a file from JSON | `src/shared/ipc/worldgen.ts` |
| `worldgen.create` | invoke | Create a worldgen file | `src/shared/ipc/worldgen.ts` |
| `worldgen.buildWorld` | invoke | Create a world's worldgen files | `src/shared/ipc/worldgen.ts` |
| `worldgen.uncreate` | invoke | Remove a created file from the draft | `src/shared/ipc/worldgen.ts` |
| `worldgen.savePlan` | invoke | Preview saving the edits | `src/shared/ipc/worldgen.ts` |
| `worldgen.save` | invoke | Save the edits, checked against `stamp` | `src/shared/ipc/worldgen.ts` |
| `worldgen.fixFeatureOrder` | invoke | Fix feature ordering | `src/shared/ipc/worldgen.ts` |
| `worldgen.server` | invoke | Scratch server status | `src/shared/ipc/worldgen.ts` |
| `worldgen.install` | invoke | Install the scratch server | `src/shared/ipc/worldgen.ts` |
| `worldgen.generate` | invoke | Start a generation run | `src/shared/ipc/worldgen.ts` |
| `worldgen.stopRun` | invoke | Stop the run | `src/shared/ipc/worldgen.ts` |
| `worldgen.startEvaluator` | invoke | Start the evaluator | `src/shared/ipc/worldgen.ts` |
| `worldgen.stopEvaluator` | invoke | Stop the evaluator | `src/shared/ipc/worldgen.ts` |
| `worldgen.compare` | invoke | Compare renders | `src/shared/ipc/worldgen.ts` |
| `worldgen.deleteRun` | invoke | Delete a run | `src/shared/ipc/worldgen.ts` |
| `worldgen.census` | invoke | Census of a run | `src/shared/ipc/worldgen.ts` |
| `worldgen.exclude` | invoke | Exclude a jar from the scratch server | `src/shared/ipc/worldgen.ts` |
| `worldgen.server` | event | Scratch server status changed | `src/shared/events.ts` |
| `worldgen.drafted` | event | The worldgen draft changed | `src/shared/events.ts` |

### worlds

| Channel | Direction | What it does | Declared in |
|---|---|---|---|
| `worlds.list` | invoke | List worlds | `src/shared/ipc/nbt.ts` |
| `worlds.detail` | invoke | Details of a world | `src/shared/ipc/nbt.ts` |
| `worlds.health` | invoke | Region file health | `src/shared/ipc/nbt.ts` |
