---
title: Settings keys
description: Every key of the settings file, with its type, default and effect, and how to read and write one.
sidebar:
  order: 3
---

This page documents 94 settings keys in 23 groups. The schema is `settingsSchema` in `app/src/shared/settings.ts`, and the defaults below are the ones in the code.

## The file

Settings are stored as `settings.json` directly in the data root. The data root is resolved by `app/src/main/services/dataRoot.ts`, in this order:

1. The folder given with `--data`.
2. The `TALIA_DATA_DIR` environment variable.
3. In development, `app/.talia-data`.
4. In a packaged build, the folder named in `data-location.txt` beside the program, or else `data` beside the program. If that folder can't be written, a per-user `TALIA` folder is used.

A missing file means all defaults. A file that isn't valid JSON or fails the schema also loads as all defaults, and the app then refuses to overwrite it until it is fixed; `app.info` reports the error. Most objects in the schema are loose, so unknown keys in them are kept on save.

## Reading and writing

In the main process, `SettingsStore` (`app/src/main/services/settings.ts`) holds the parsed settings: read `settings.current`, write with `settings.save(next)`, which validates the whole object, writes a temporary file and renames it over `settings.json`. It also watches the file, so a save from another window of the app is picked up.

The renderer uses two [IPC channels](/talia/interfaces/ipc-channels/). `settings.get` returns the whole object, and `settings.set` takes the whole object back and returns what was saved, so change a key on a copy of the current value. After a save, main sends the `settings.changed` event.

```ts
const current = await invoke('settings.get')
await invoke('settings.set', { ...current, git: { ...current.git, push: true } })
```

To add a setting, add it with a default to `settingsSchema` or one of the group schemas it is built from. A default is what lets an existing file keep loading.

## Keys


### paths

Machine paths. Each is optional.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `paths.minecraft_instance_roots` | string list | empty list | Extra folders to search for instances, besides the launcher folders found automatically |
| `paths.disabled_launcher_folders` | string list | empty list | Detected launcher folders to leave out of the instance list |
| `paths.minecraft_versions_root` | string or null | `null` | Folder searched first for the vanilla and NeoForge jars |
| `paths.aseprite_exe` | string or null | `null` | Aseprite program or install folder |
| `paths.blockbench_exe` | string or null | `null` | Blockbench program or install folder |
| `paths.collapsible_groups_library` | string or null | `null` | Folder of shared group files used by Content Sync (only in builds that ship it) |
| `paths.mod_source_roots` | string list | empty list | Folders searched for Gradle mod projects, so the mod list can flag a jar whose source has moved on |
| `paths.library_jar_folders` | string list | empty list | Folders of loose mod jars added to the Mod Library |
| `paths.vineflower_jar` | string or null | `null` | Decompiler jar used by the Mod Library |

### convention

The pack convention file.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `convention.file` | string or null | `null` | Path of the convention file to load |

### launch

Launching and choosing packs.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `launch.closeLauncher` | boolean | `true` | Close CurseForge once the game boots, if Launch Pack had to start it |
| `launch.fixLoader` | boolean | `true` | Switch the CurseForge profile to the NeoForge version the pack needs before launch |
| `launch.priority` | list of `curseforge`, `instance-json`, `prism`, `moddev`, `folder` | `curseforge`, `prism`, `instance-json`, `moddev`, `folder` | Launcher order when a pack is installed more than once. An invalid value falls back to the default |
| `launch.prefer` | `dev`, `live` or `any` | `dev` | Which copy of a pack an AI session opens first. An invalid value falls back to the default |
| `launch.environments` | map of instance key to `dev` or `live` | `{}` | Instances marked on the Welcome page |

### git

Git features.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `git.commit` | boolean | `true` | Staging and commit in the Release tab |
| `git.push` | boolean | `false` | Push button in the Release tab |
| `git.blame` | boolean | `true` | Line blame in the editor |

### github

GitHub account and issue tracking.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `github.account` | `gh`, `token` or null | `null` | How the account is connected. `settings.set` keeps the stored value |
| `github.login` | string or null | `null` | Account name. `settings.set` keeps the stored value |
| `github.trackPublicRepos` | boolean | `true` | Track your public repositories |
| `github.trackPrivateRepos` | boolean | `true` | Track your private repositories |
| `github.trackSharedRepos` | boolean | `false` | Track repositories shared with you |
| `github.sharedOwners` | string list | empty list | Owners whose shared repositories are tracked |
| `github.excludedRepos` | repository list | empty list | Repositories left out of tracking |
| `github.pins` | map of tracker to label to instance folder name | `{}` | Tracker labels pinned to instances |
| `github.links` | map of workspace root to `owner/repo` | `{}` | Packs linked to a repository |
| `github.packLabels` | map to `{ prefixes, nameFiller }` | `{}` | Label prefixes that mark which pack an issue is about |
| `github.cloneRoot` | string or null | `null` | Folder that repositories are cloned into |

### editor

The code editor.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `editor.theme` | string | `system` | `system`, `dark`, `light` or a custom theme id |
| `editor.fontSize` | integer 8 to 40 | `15` | Font size |
| `editor.fontFamily` | string or null | `null` | Font; null uses the built-in list |
| `editor.wordWrap` | boolean | `false` | Wrap long lines |
| `editor.minimap` | boolean | `true` | Show the minimap |
| `editor.breadcrumbs` | boolean | `true` | Show breadcrumbs |
| `editor.inlineIcons` | boolean | `true` | Item, fluid and tag icons beside ids |
| `editor.closedTabHistory` | integer 0 to 50 | `10` | Closed tabs that can be reopened |
| `editor.revealHighlightMs` | integer 0 to 5000 | `1000` | How long a jumped-to line stays highlighted; 0 turns it off |
| `editor.zoomNoticeMs` | integer 0 to 10000 | `2000` | How long the zoom level shows; 0 turns it off |
| `editor.saveEntryKey` | `both`, `enter`, `space` or `none` | `both` | Key that saves an open loot or reward entry |

### terminal

The embedded terminal.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `terminal.defaultProfile` | string or null | `null` | Profile id to open first; null takes the first available |
| `terminal.profiles` | list of `{ name, command, args }` | empty list | Your own terminal profiles |
| `terminal.fontSize` | integer 8 to 40 | `15` | Font size |
| `terminal.fontFamily` | string or null | `null` | Font; null uses the built-in list |
| `terminal.cursorStyle` | `block`, `bar` or `underline` | `block` | Cursor shape |
| `terminal.cursorBlink` | boolean | `true` | Blink the cursor |
| `terminal.scrollback` | integer 0 to 100000 | `5000` | Lines kept above the screen |
| `terminal.copyOnSelect` | boolean | `false` | Copy a mouse selection |
| `terminal.appCommands` | string list | `terminal.toggle`, `terminal.new`, `workbench.commandPalette`, `tabs.next`, `tabs.previous`, `view.fullScreen` | Command ids whose keys go to the app while a terminal has focus |

### sounds

Sounds.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `sounds.attention` | boolean | `true` | Chime when the app needs you |

### tools

External tools.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `tools.textureLinter` | `{ command, args }` or null | `null` | Texture linter; `{file}` in an argument becomes the texture path. Null hides the Lint button |

### ai

AI integration. It is off on a fresh install. `enabled`, `mcp` and `registrations` are managed by the `ai.*` channels, and `settings.set` keeps their stored values.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `ai.enabled` | boolean | `false` | AI integration is on |
| `ai.cliProfiles` | list of `{ name, command, args }` | empty list | Terminal profiles for AI CLIs, offered while integration is on |
| `ai.mcp.http` | boolean | `false` | Also serve MCP over HTTP |
| `ai.mcp.port` | integer 1024 to 65535 or null | `null` | HTTP port, saved once the server has one |
| `ai.mcp.token` | string of 32 or more characters, or null | `null` | Server token, generated when integration is first turned on. It is a secret |
| `ai.readFolders` | string list | empty list | Extra folders MCP tools may read |
| `ai.driveInstances` | string list | empty list | Game folders AI may drive |
| `ai.driveFolders` | string list | empty list | Folders whose games AI may always drive |
| `ai.secondClients` | boolean | `false` | Allow a second game client for AI acting calls |
| `ai.registrations` | list of `{ cli, transport, at, via? }` | empty list | CLIs the MCP server was registered with |
| `ai.crashReportTemplate` | string | built-in text | Prompt for a crash report |
| `ai.questFindingsTemplate` | string | built-in text | Prompt for quest findings |
| `ai.problemsTemplate` | string | built-in text | Prompt for problems |
| `ai.problemBatchTemplate` | string | built-in text | Prompt for a batch of problems |
| `ai.recipeConflictTemplate` | string | built-in text | Prompt for a recipe conflict |
| `ai.changelogTemplate` | string | built-in text | Prompt for a changelog |
| `ai.issueTemplates.read` | string | built-in text | Prompt for a first read of an issue |
| `ai.issueTemplates.investigate` | string | built-in text | Prompt for investigating an issue |
| `ai.issueTemplates.fix` | string | built-in text | Prompt for fixing an issue |
| `ai.issueTemplates.report` | string | built-in text | Prompt for writing a report |
| `ai.issueTemplates.reply` | string | built-in text | Prompt for a reply |

### logging

Logs.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `logging.level` | log level | `info` | Lowest level written to `debug.log` |

### developer

Developer mode.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `developer.enabled` | boolean | `false` (from `src/shared/releaseDefaults.json`) | Developer mode: the `dev.log` trace and developer-only tools |

### updates

Update checks.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `updates.check` | boolean | `false` (true when the build has an update source) | Check at start and on a timer |
| `updates.intervalMinutes` | integer 0 to 1440 | `60` | Minutes between checks; 0 checks only at start. An invalid value becomes 60 |
| `updates.source` | string or null | the build's `updateSource`, `null` here | Where updates are looked for: a folder, an `https` address or `github:owner/repo` |

### activityBar

The activity bar.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `activityBar.order` | string list | empty list | Saved icon order |
| `activityBar.unpinned` | string list | empty list | Views removed from the bar |

### keybindings

App keyboard shortcuts. This key is a map and has no sub-keys.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `keybindings` | map of command id to key string or null | `{}` | Overrides of the app's default keys; null leaves the command unbound |

### keybinds

The Keybinds view, which edits the pack's Minecraft key mappings.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `keybinds.ignoredMods` | string list | empty list | Mods left out of conflict checks |

### quests

Quest checks and the quest board.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `quests.rules` | map of rule id to `{ enabled?, severity?, value? }` | `{}` | Overrides of the quest check rules |
| `quests.gridSnap` | number 0 to 8 | `0.5` | Snap step on the quest board; 0 turns snapping off |

### generators

Generators.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `generators.presetsFolder` | string or null | `null` | Preset folder; null uses `presets` under the data root |

### analysis

Pack analysis.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `analysis.rawMaterialTags` | string list | empty list | Tags treated as raw materials |

### tags

The Tags view.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `tags.favourites` | string list | empty list | Pinned tags |

### storage

Disk use of the data folder.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `storage.capGb` | number 0 to 100000 | `0` | Size cap in GB; 0 means no cap |
| `storage.autoFree` | map of store id to boolean | `{}` | Stores that may be cleared to stay under the cap |

### worldgen

Worldgen scratch server.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `worldgen.keepRuns` | integer 1 to 50 | `5` | Generation runs kept |
| `worldgen.serverMemoryMb` | integer 1024 to 65536 | `4096` | Server memory in MB |

### commands

The command builder.

| Key | Type | Default | What it controls |
|---|---|---|---|
| `commands.copySlash` | `keep`, `add` or `strip` | `keep` | Leading slash on copied commands |
| `commands.ids` | `full` or `short` | `full` | Whether suggestions show the `minecraft:` namespace |
| `commands.sort` | `relevance`, `name` or `id` | `relevance` | Order of suggestions |
| `commands.language` | language code | `en_us` | Language of item names |
