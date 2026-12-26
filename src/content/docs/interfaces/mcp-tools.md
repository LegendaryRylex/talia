---
title: MCP tools
description: The MCP server built into TALIA, how a client connects to it and every tool it registers.
sidebar:
  order: 4
---

TALIA's MCP server registers 199 tools in 37 name-prefix groups. They read the open pack as TALIA has indexed it, change some of its files, open views in the app and drive a running game through the [companion mod](/talia/interfaces/live-channel/).

## Turning it on

AI integration is off on a fresh install. The server does not start until `ai.enabled` is on and a token exists. Turning the integration on creates a random 32-byte token (base64url) and saves it in `settings.json`. A single pack can also turn AI integration off, and then only the `workspace_status` and `workspace_open` tools answer.

## Connecting

The server speaks JSON-RPC 2.0 over HTTP `POST` on the path `/mcp`. Every request needs `Authorization: Bearer <token>`. Request bodies are capped at 16 MiB.

It always listens on a named pipe (a socket file outside Windows). It also listens on a TCP port on `127.0.0.1` when the local HTTP option is on. On the TCP port it refuses a `Host` or `Origin` header that is not `127.0.0.1` or `localhost`.

| Route | How it works |
|---|---|
| stdio bridge | The client runs TALIA's executable in Node mode with `out/main/mcpBridge.js --data <data folder>`. The bridge reads the token from `settings.json` and forwards each stdin line to a window's pipe. |
| stdio proxy | `talia-mcp-proxy.py`, a stdio server that can answer listings while TALIA is closed and start it on the first call. Its contract is in `app/docs/external-control.md`. |
| HTTP | The client posts to `http://127.0.0.1:<port>/mcp`. The port is chosen on first start and saved. |

Each window writes `mcp-endpoints/<window>.json` in the data folder with its pipe, HTTP address, process id, pack roots and protocol versions. The token is not in that file. TALIA can register itself with Claude Code and Codex CLI through their own `mcp add` commands, and terminals inside TALIA get `TALIA_MCP_TOKEN`, `TALIA_WINDOW` and, with HTTP on, `TALIA_MCP_URL`.

The protocol versions are `2025-11-25`, `2025-06-18`, `2025-03-26` and `2024-11-05`. The server also serves prompts and three resources: `talia://workspace/profile`, `talia://workspace/problems` and `talia://workspace/open-files`.

## Declaring a tool

A tool is an entry in an object in `app/src/shared/mcp.ts` or one of the `app/src/shared/mcp*Tools.ts` files. They are merged into `mcpTools`.

```ts
export interface McpToolDef {
  title: string
  kind: McpToolKind           // 'read' | 'write' | 'game' | 'open'
  announced?: McpToolKind
  description: string
  input: z.ZodObject
}
```

The handler is a runner in `app/src/main/mcp/*Tools.ts`, merged in `app/src/main/mcp/tools.ts`:

```ts
type Runner = (deps: ToolDeps, raw: never) => Promise<ToolResult>
```

`live_` tools have no runner there. `runLiveTool` in `app/src/main/mcp/live.ts` dispatches them.

`app/src/main/mcp/protocol.ts` validates the arguments against `input` before the handler runs. The input schema is sent to clients as JSON Schema. A handler refuses by throwing `ToolRefusal`, and the client gets the message as an error result.

Most tools need an open pack. The exceptions are listed in `MCP_PACKLESS_TOOLS` in `mcp.ts`, which includes the `issues_`, `live_` and `jars_` tools. The `issues_` tools are only listed when the issue service is available.

## Writes and their guards

The Access column says what a tool does. `write` changes TALIA's own state or files, or the pack's files, and `write (game)` acts in a running game.

The `write` tools that change pack files go through the same services the editors use:

- A write outside the open workspace, or in a read-only workspace, is refused.
- `config/collapsiblegroups` and `saves` are refused while the game is running. `config/ftbquests` is refused while a world of the instance is open, unless quest sync with the game handles the write.
- `generators_write` takes the stamp returned by `generators_emit` and is refused when the output or the files on disk changed since.
- A change to pack files is recorded in the MCP panel, where the user can keep or revert it. `changes_list` returns the same list.
- `worldgen_set`, `worldgen_create` and `worldgen_build_world` make unsaved drafts. Nothing reaches the pack until the user saves.
- The `issues_` write tools change TALIA's issue records.

`worldgen_run` (generate) and `pack_boot_check` also need **Let the AI run the scratch server**.

## How `live_` tools reach a game

A `live_` tool picks a game from `instance` (a game directory, or `headless` for the scratch server's game) and `pid`, and defaults to the open pack. It then sends one request over the [companion live channel](/talia/interfaces/live-channel/). `live_log` and `live_clients` work with no game running.

Driving a game needs **Let the AI drive the game** for that game, or the scratch server setting for `headless`. TALIA also gives one MCP session at a time the right to act in a game. Other sessions queue with `live_wait_turn`. A game the user keeps private is not touched, and the acting session is moved to a second client when that is allowed in settings.

## Tools

### `workspace_` (6)

| Tool | What it does | Access |
|---|---|---|
| `workspace_info` | The open pack: folder, versions, read-only state, open files and views | read |
| `workspace_status` | Whether a pack is open, which one, index progress and what it lacks from the game | read |
| `workspace_open` | Open a pack folder and wait until its index can be read | write |
| `workspace_setup` | Fetch from a running game what the files cannot give: icons, registries, tags, trades, commands | write (game) |
| `workspace_staged` | Changes staged in the reward table, quest and loot views and not saved yet | read |
| `workspace_allow` | Settings for game driving and the scratch server | write |

### `live_` (91)

| Tool | What it does | Access |
|---|---|---|
| `live_test_world` | Put the open pack's game into one of TALIA's test worlds | write (game) |
| `live_clients` | List running clients that have the companion | read |
| `live_launch` | Start a mod's dev client through its Gradle run task | write (game) |
| `live_relaunch` | Restart a dev client after a rebuild and return it to its world and screen | write (game) |
| `live_attach` | Adopt a game you started yourself so `live_quit` may close it | write (game) |
| `live_install` | Put the companion jar into a dev run's `mods/` folder | write (game) |
| `live_state` | Phase, world and open screen of a running game | read |
| `live_command` | Run game commands as the host player | write (game) |
| `live_screenshot` | A PNG frame of the game | depends on the action |
| `live_log` | Newest records of `logs/latest.log`, read from disk | read |
| `live_log_tail` | Log records at info and above since a cursor, held in memory by the companion | read |
| `live_wait` | Wait until the game reaches a state | read |
| `live_reload` | Reload data or resource packs and return the errors and warnings logged | reloads the game |
| `live_kubejs` | Run JavaScript as a KubeJS server script | write (game) |
| `live_kubejs_result` | Collect the output of a background `live_kubejs` call | read |
| `live_kubejs_trace` | Report which KubeJS event handlers fired over a window of ticks | read |
| `live_open_world` | Open a singleplayer world from the title screen | write (game) |
| `live_join_server` | Join a multiplayer server from the title screen | write (game) |
| `live_create_world` | Create a singleplayer world through the game's create-world screen | write (game) |
| `live_leave_world` | Save and quit to the title screen | write (game) |
| `live_quit` | Close the game as its Quit Game button does | write (game) |
| `live_inventory` | The host player's items, and snapshots to restore them | depends on the action |
| `live_set_slot` | Select a hotbar slot or put a stack into an inventory slot | write (game) |
| `live_teleport` | Move the host player | write (game) |
| `live_look_at` | Turn the host player's head | write (game) |
| `live_frame_block` | Fly the camera to frame a block or box | write (game) |
| `live_use_on_block` | Right-click a block with the held item | write (game) |
| `live_use_item` | Right-click the air with the held item | write (game) |
| `live_attack_block` | Start breaking a block | write (game) |
| `live_break_block` | Break a block through the server's break path | write (game) |
| `live_attack_entity` | Attack an entity with the held item | write (game) |
| `live_use_on_entity` | Right-click an entity | write (game) |
| `live_screen` | What is on the open screen | depends on the action |
| `live_click_slot` | Click a container slot | write (game) |
| `live_click_widget` | Click a widget or component on the screen | write (game) |
| `live_key` | Press a key or key binding | write (game) |
| `live_scroll` | Scroll the mouse wheel | write (game) |
| `live_drag` | Press, move along a path and release | write (game) |
| `live_mouse` | Drive the mouse one step at a time | write (game) |
| `live_type` | Type into the focused text field | write (game) |
| `live_close_screen` | Close the open screen | write (game) |
| `live_tooltip` | Tooltip lines of a slot or item stack | depends on the action |
| `live_jei` | JEI's item list and recipe views | depends on the action |
| `live_guide` | GuideMe guides in the running game | depends on the action |
| `live_item` | An item stack as the game builds it | read |
| `live_window` | Resize the game window | write (game) |
| `live_gui_fit` | Check how the open screen fits other window sizes and GUI scales | write (game) |
| `live_options` | Set client options by their `options.txt` names | write (game) |
| `live_block` | Block id, state and block entity NBT at a position | read |
| `live_capabilities` | What a block exposes through NeoForge capabilities | read |
| `live_blocks` | Read every block in a small box | read |
| `live_machine` | Why a fuel or heat machine may not be running | read |
| `live_ae2_node` | AE2 grid nodes of a block entity | read |
| `live_ae2_plan` | Run AE2's crafting calculation for an item | read |
| `live_ae2_craft` | Calculate a plan and start the crafting job | write (game) |
| `live_ae2_jobs` | Crafting CPUs of an AE2 grid | read |
| `live_ae2_store` | Insert into or extract from AE2 grid storage | write (game) |
| `live_ae2_patterns` | Patterns offered by each crafting provider | read |
| `live_ae2_encode` | Encode an AE2 crafting pattern | write (game) |
| `live_insert` | Push items, energy or fluid into a block | write (game) |
| `live_extract` | Pull items, energy or fluid out of a block | write (game) |
| `live_set_contents` | Write a block's item slots and stored energy | write (game) |
| `live_mi_power` | Power a Modern Industrialization machine or battery | depends on the action |
| `live_carryon` | Read or place what Carry On holds | depends on the action |
| `live_quests` | The quest book as the host player's team sees it, and edits to it | depends on the action |
| `live_neosync` | NeoSync and Graveless state of the host player | depends on the action |
| `live_computer` | Drive a ComputerCraft computer | depends on the action |
| `live_showoff` | Render one subject offscreen to a PNG through Modpack Assistant | depends on the action |
| `live_assistant` | Drive Modpack Assistant commands and collect their output | depends on the action |
| `live_mi_pipe` | Read or change Modern Industrialization pipe connections | depends on the action |
| `live_mi_multiblock` | Read or recheck a Modern Industrialization multiblock | depends on the action |
| `live_signal` | Redstone and light at a block | read |
| `live_place` | Place a block | write (game) |
| `live_registry` | Entries of a registry as the game has them | read |
| `live_ticks` | Tick time and TPS | read |
| `live_tick_control` | Freeze, step or unfreeze server ticks | write (game) |
| `live_wait_ticks` | Wait for a number of game ticks | read |
| `live_wait_until` | Poll a server value until a comparison holds | read |
| `live_entities` | Entities near the player or a point | read |
| `live_kill` | Kill every entity of a type in a radius | write (game) |
| `live_hud` | Text the in-world HUD draws | read |
| `live_sounds` | Sounds the client has played | read |
| `live_loot_roll` | Roll a loot table and count the results | write (game) |
| `live_find_blocks` | Find blocks of an id or tag in loaded chunks | read |
| `live_creative` | Creative inventory tabs and their contents | depends on the action |
| `live_recipes` | Recipes as the game resolves them | read |
| `live_biome` | A biome as the game has it loaded | read |
| `live_structure` | Generated structures at a position | depends on the action |
| `live_sprite` | Whether an atlas sprite is animated, and its frames | read |
| `live_wait_turn` | Wait for this session's turn on a shared game | read |
| `live_release` | Give up this session's turn | read |

### `index_` (9)

| Tool | What it does | Access |
|---|---|---|
| `index_items` | Search items by id or display name | read |
| `index_fluids` | Search fluids or read one fluid's details | read |
| `index_item` | Everything the index knows about one item | read |
| `index_tags_resolve` | How a tag is built and what it holds | read |
| `index_recipes` | Recipes by output, type or id | read |
| `index_mods` | Installed mod ids | read |
| `index_lang` | English lang entries | read |
| `index_refresh` | Rescan the structure files | read |
| `index_rebuild` | Rebuild the item, tag, recipe and lang index | write (index only) |

### `recipes_` (5)

| Tool | What it does | Access |
|---|---|---|
| `recipes_lookup` | Recipes that make or take an item | read |
| `recipes_audit` | Check the graph of recipes that load | read |
| `recipes_tree` | Expand an item down to raw materials | read |
| `recipes_check` | Judge a recipe before it is written | read |
| `recipes_types` | Recipe types in the pack and where each shape comes from | read |

### `loot_` (3)

| Tool | What it does | Access |
|---|---|---|
| `loot_odds` | Chance and stack size of every entry in a loot table | read |
| `loot_audit` | Check every loot table that loads | read |
| `loot_find` | Loot tables that can drop an item or tag | read |

### `tags_` (1)

| Tool | What it does | Access |
|---|---|---|
| `tags_audit` | Check item and block tags | read |

### `assets_` (3)

| Tool | What it does | Access |
|---|---|---|
| `assets_audit` | Check the assets of the pack's own items | read |
| `assets_icon` | The rendered icon of an item as a PNG | read |
| `assets_find` | Asset paths across the pack | read |

### `quests_` (11)

| Tool | What it does | Access |
|---|---|---|
| `quests_list` | Chapters and their quests | read |
| `quests_check` | Quest book checks | read |
| `quests_reward_tables` | Reward tables with staged changes applied | read |
| `quests_set` | Set a field of one or many quest book objects | write |
| `quests_replace` | Find and replace in quest text | write |
| `quests_add` | Create quest book objects in one batch | write |
| `quests_delete` | Delete quest book objects | write |
| `quests_find` | Find quests by task, reward or dependency | read |
| `quests_inspect` | Every settable field of one quest book object | read |
| `quests_preview` | One quest as a player sees it | read |
| `quests_port_check` | Quest items that no longer resolve after a mod change | read |

### `pack_` (2)

| Tool | What it does | Access |
|---|---|---|
| `pack_timings` | Last boot and KubeJS load times from the logs | read |
| `pack_boot_check` | Boot a copy of the pack on the scratch server | write |

### `crash_` (1)

| Tool | What it does | Access |
|---|---|---|
| `crash_analyze` | Reduce a crash report or log to its root cause | read |

### `nbt_` (2)

| Tool | What it does | Access |
|---|---|---|
| `nbt_read` | Read an NBT file or region chunk | read |
| `nbt_write` | Change an NBT file or region chunk | write |

### `structure_` (2)

| Tool | What it does | Access |
|---|---|---|
| `structure_render` | Draw a structure template as a PNG | read |
| `structure_sample` | Assemble a jigsaw structure for a seed and report it | read |

### `worldgen_` (10)

| Tool | What it does | Access |
|---|---|---|
| `worldgen_preview` | Draw simulated terrain as a PNG | read |
| `worldgen_probe` | Simulated world generation at one position | read |
| `worldgen_file` | A worldgen file, draft or pack copy | read |
| `worldgen_set` | Change a worldgen file as an unsaved draft | write |
| `worldgen_list` | Worldgen files of one kind | read |
| `worldgen_create` | Start a new worldgen file as a draft | write |
| `worldgen_build_world` | Build a world from picked biomes as a draft | write |
| `worldgen_feature_census` | Count one placed feature in a simulated area | read |
| `worldgen_save_plan` | What saving the worldgen drafts would do | read |
| `worldgen_run` | Run real world generation on the scratch server | write |

### `region_` (2)

| Tool | What it does | Access |
|---|---|---|
| `region_chunk` | What one chunk of a region file holds | read |
| `region_list` | Chunks a region file stores | read |

### `worlds_` (1)

| Tool | What it does | Access |
|---|---|---|
| `worlds_list` | Worlds in the saves folder | read |

### `generators_` (3)

| Tool | What it does | Access |
|---|---|---|
| `generators_emit` | Preview a file from a generator schema, or list the schemas | read |
| `generators_write` | Write the previewed files into a datapack or resource pack | write |
| `generators_pick` | Ids a generator field accepts | read |

### `issues_` (10)

| Tool | What it does | Access |
|---|---|---|
| `issues_find` | Tracked issues | read |
| `issues_sidebar` | The Issues tab as the user has it filtered | read |
| `issues_thread` | One tracked issue with its thread | read |
| `issues_record` | Save a first read of an issue | write |
| `issues_status` | Set an issue's status | write |
| `issues_diagnose` | Save the conclusion of an investigation | write |
| `issues_queue` | Queue an issue for a kind of work | write |
| `issues_outcome` | Record the result of a pass and clear the queue | write |
| `issues_journal` | Append a line to an issue's journal | write |
| `issues_report` | Record the mod report of an issue | write |

### `reports_` (1)

| Tool | What it does | Access |
|---|---|---|
| `reports_guide` | Guide for writing a bug report to a mod author | read |

### `editor_` (3)

| Tool | What it does | Access |
|---|---|---|
| `editor_open` | Open a file in the editor | opens a view |
| `editor_reveal` | Show a file in the Explorer | opens a view |
| `editor_tabs` | Open tool tabs | opens a view |

### `guide_` (5)

| Tool | What it does | Access |
|---|---|---|
| `guide_check` | GuideMe page diagnostics | read |
| `guide_list` | Every GuideMe guide, read from files | read |
| `guide_tree` | A guide's navigation tree | read |
| `guide_page` | One guide page's text and front matter | read |
| `guide_components` | Component tags a guide page may use | read |

### `structures_` (2)

| Tool | What it does | Access |
|---|---|---|
| `structures_find` | Structure worldgen data in the pack | read |
| `structures_blocks` | Count blocks across structure templates | read |

### `spawner_` (1)

| Tool | What it does | Access |
|---|---|---|
| `spawner_check` | Lint a trial spawner | read |

### `world_` (1)

| Tool | What it does | Access |
|---|---|---|
| `world_scan` | Count block entities, entities or structures in a world | read |

### `commands_` (2)

| Tool | What it does | Access |
|---|---|---|
| `commands_check` | Check command lines offline | read |
| `commands_stack` | One item stack in every output form | read |

### `model_` (1)

| Tool | What it does | Access |
|---|---|---|
| `model_check` | Check a block model, item model or blockstate | read |

### `library_` (2)

| Tool | What it does | Access |
|---|---|---|
| `library_search` | Search assets of every installed mod | read |
| `library_mod` | One mod of the mod library | read |

### `entity_` (1)

| Tool | What it does | Access |
|---|---|---|
| `entity_view` | How TALIA draws an entity | read |

### `jars_` (4)

| Tool | What it does | Access |
|---|---|---|
| `jars_search` | Text search in mod jars | read |
| `jars_read` | Read one text entry from a jar | read |
| `jars_class` | Read one class from the jars | read |
| `jars_refs` | Find bytecode references to a method, field or class | read |

### `mods_` (1)

| Tool | What it does | Access |
|---|---|---|
| `mods_check` | Mod set problems that can stop a boot | read |

### `overrides_` (3)

| Tool | What it does | Access |
|---|---|---|
| `overrides_status` | Pack files that replace jar files | read |
| `overrides_resolve` | Settle changed or vanished overrides | write |
| `overrides_write` | Write a pack copy of a jar file | write |

### `keybinds_` (2)

| Tool | What it does | Access |
|---|---|---|
| `keybinds_check` | Keybind conflicts | read |
| `keybinds_set` | Set one key in the keybind defaults file | write |

### `skills_` (3)

| Tool | What it does | Access |
|---|---|---|
| `skills_list` | Pufferfish's Skills sources in the pack | read |
| `skills_category` | One skill category's files | read |
| `skills_write` | Replace one file of a skill category | write |

### `release_` (1)

| Tool | What it does | Access |
|---|---|---|
| `release_status` | Version, changelog and release state | read |

### `changelog_` (1)

| Tool | What it does | Access |
|---|---|---|
| `changelog_anchor` | Where the next changelog entry starts | read |

### `changes_` (1)

| Tool | What it does | Access |
|---|---|---|
| `changes_list` | Changes MCP clients made | read |

### `lint_` (1)

| Tool | What it does | Access |
|---|---|---|
| `lint_text` | Lint unsaved script text | read |

### `problems_` (1)

| Tool | What it does | Access |
|---|---|---|
| `problems_list` | Diagnostics in the Problems panel | read |
