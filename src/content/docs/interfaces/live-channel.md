---
title: Companion live channel
description: How TALIA talks to its companion mod in a running game, and every request the mod answers.
sidebar:
  order: 6
---

The companion is TALIA's own NeoForge mod in `app/companion`. While a game runs, it listens on a loopback TCP port, and the app sends it one request per connection. The [MCP `live_` tools](/talia/interfaces/mcp-tools/) use this channel.

## Finding a running game

The companion writes `local/talia/live.json` in the game directory.

| Field | Meaning |
|---|---|
| `host` | Always `127.0.0.1` |
| `port` | A free port picked at start |
| `token` | 24 random bytes as hex, new for each game start |
| `pid` | The game's process id |
| `minecraft`, `companion` | Game and companion versions |
| `primary` | True for the game that holds `live.json` |

When a live process already holds `live.json`, a second game from the same directory writes `live-<pid>.json`. The app reads every such file, drops those whose process is gone and ignores any that names a host other than loopback. With several games in one directory it uses the primary one unless a `pid` is given.

A client also lists itself as `<pid>.json` in the `talia-companion` folder under the system temp directory, with its game directory and port and without the token. The app reads that folder to list games outside the open pack. A headless server writes `live.json` but no temp listing.

The companion removes its files when the game shuts down.

## Messages

A request is one line of JSON ending in a newline. The fields of the operation sit beside `token` and `op`.

```json
{"token": "<token from live.json>", "op": "block.at", "x": 0, "y": 64, "z": 0}
```

The reply is one line of JSON, and the connection then closes.

| Field | Meaning |
|---|---|
| `ok` | `false` on failure. The companion sets `true` when a handler leaves it out. |
| `error` | The reason, when `ok` is `false` |
| `incidents` | Added when a crash or server stop was noticed since the last request |

Other fields depend on the operation. The token is compared in constant time, and a request with a missing or wrong token, or no `op`, fails. A request is capped at 8 MiB, and the app rejects a reply over 16 MiB. The app's default timeout is 25 seconds.

On the app side, `askLive` in `app/src/main/services/liveChannel.ts` sends the request. For the operations that have a zod schema in `app/src/shared/liveReplies.ts` (20 of them), `readReply` checks the reply against it, and asks for a companion update when the shape does not match.

## Routing in the game

`LiveChannel` (`app/companion/common`) accepts the connection, checks the token and answers `log.tail` itself. Every other request goes to a `LiveChannel.Handler`:

```java
JsonObject handle(String op, JsonObject request) throws Exception;
```

On a client the handler is `LiveOps`. It takes the `quests.` operations and a few of its own, then passes the rest to `LiveDrive`, which picks a class by the prefix of `op`. On a headless server the handler is `ServerLiveOps`, which serves a smaller set: world generation, ticks and waits, blocks, registries, entities, loot, KubeJS tracing, recipes, biomes, structures, commands, data reload, state and quit. Work that touches the game is handed to the client or server thread, and the request thread waits for it.

An operation with no handler gets `ok: false` with `unknown request <op>`.

## Exports

Bulk data does not go over the socket. The app writes `local/talia/request.json` with an `id` and `what`, the companion polls for it about once a second and writes its export files to `local/talia/`, and `result.json` carries the `id`, `status` and `message` back. `what` is `all` or one of `registries`, `icons`, `entities`, `trades`, `commands`, `keybinds` and `conflicts`. In game, `/talia export` runs the same exports.

## Building and installing

The sources are split three ways: `common` and `shared` compile into every build, and `neoforge-1.21.1` and `neoforge-26.1.2` hold the code for one game version each. `app/companion/common.gradle` adds the two shared trees to each version project.

`npm run companion` in `app/` runs `companion/build.mjs`. It runs `gradlew build` in every `neoforge-*` folder with the app's version and copies `talia-companion-<minecraft>-<version>.jar` to `app/resources/companion`. The packaged app ships that folder.

TALIA installs the jar matching the open pack's Minecraft version into the pack's `mods/` folder and removes older companion jars. It refuses to install or remove while the game is running or when the workspace is read-only. An installed companion that is out of date is also updated before the game is launched from TALIA. For a mod's dev run, the `live_install` tool puts the jar into the run's `mods/` folder.

## Operations

The companion answers these 131 operations.

| `op` | What it does | Handled in |
|---|---|---|
| `assistant.info` | What Modpack Assistant offers in this game | `LiveAssistant` |
| `assistant.run` | Run a Modpack Assistant command | `LiveAssistant` |
| `assistant.status` | State of a running Modpack Assistant job | `LiveAssistant` |
| `biome.read` | A loaded biome | `LiveInspect` |
| `block.ae2_craft` | Start an AE2 crafting job | `LiveBlocks` |
| `block.ae2_encode` | Encode an AE2 pattern | `LiveBlocks` |
| `block.ae2_jobs` | AE2 crafting CPUs | `LiveBlocks` |
| `block.ae2_node` | AE2 grid nodes of a block | `LiveBlocks` |
| `block.ae2_patterns` | Patterns on an AE2 grid | `LiveBlocks` |
| `block.ae2_plan` | Calculate an AE2 crafting plan | `LiveBlocks` |
| `block.ae2_store` | Insert into or extract from AE2 storage | `LiveBlocks` |
| `block.at` | Block, state and block entity at a position | `LiveBlocks` |
| `block.capabilities` | NeoForge capabilities of a block | `LiveBlocks` |
| `block.extract` | Pull from a block's capability | `LiveBlocks` |
| `block.insert` | Push into a block's capability | `LiveBlocks` |
| `block.place` | Place a block | `LiveBlocks` |
| `block.region` | Read a box of blocks | `LiveBlocks` |
| `block.set_contents` | Set a block's slots and energy | `LiveBlocks` |
| `block.signal` | Redstone and light at a block | `LiveBlocks` |
| `blocks.find` | Find blocks by id or tag | `LiveQueries` |
| `carryon.place` | Place what Carry On holds | `LiveCarryOn` |
| `carryon.read` | What Carry On holds | `LiveCarryOn` |
| `command.run` | Run game commands | `LiveOps`, `ServerLiveOps` |
| `computer.power` | Turn a ComputerCraft computer on or off | `LiveComputer` |
| `computer.read` | Read a computer's screen | `LiveComputer` |
| `computer.run` | Run a program on a computer | `LiveComputer` |
| `computer.type` | Type into a computer | `LiveComputer` |
| `creative.items` | Items of a creative tab | `LiveCreative` |
| `creative.select` | Select a creative tab | `LiveCreative` |
| `creative.tabs` | List creative tabs | `LiveCreative` |
| `data.reload` | Reload data packs | `LiveDrive`, `ServerLiveOps` |
| `entities.kill` | Remove entities of a type | `LiveEntities` |
| `entities.near` | Entities near a point | `LiveEntities` |
| `game.human` | Report input from a person at the game | `LiveOps` |
| `game.launch` | The launch command of the running game | `LiveOps` |
| `game.quit` | Close the game | `LiveDrive`, `ServerLiveOps` |
| `game.resume` | Close the pause screen | `LiveOps` |
| `game.state` | Phase, world, screen and player | `LiveOps`, `ServerLiveOps` |
| `game.wait` | Wait for a game state | `LiveDrive` |
| `guide.check` | Check guide pages | `GuideOps` |
| `guide.follow` | Follow a link in a guide | `GuideOps` |
| `guide.open` | Open a guide page | `GuideOps` |
| `guide.read` | Read a guide page | `GuideOps` |
| `guide.scroll` | Scroll the guide screen | `GuideOps` |
| `hud.read` | Text drawn by the HUD | `LiveHud` |
| `item.inspect` | Build an item stack and describe it | `LiveDrive`, `LiveEntities` |
| `jei.await_rebuild` | Wait for a new JEI runtime | `LiveJei` |
| `jei.capture` | Capture a recipe screen | `JeiOps` |
| `jei.generation` | Which JEI runtime is loaded | `LiveJei` |
| `jei.layout` | Layout of the JEI recipe screen | `JeiOps` |
| `jei.read` | Read the JEI recipe view | `JeiOps` |
| `jei.search` | Search the JEI item list | `JeiOps` |
| `jei.select_category` | Switch the JEI category | `JeiOps` |
| `jei.show` | Open recipes or uses of an item | `JeiOps` |
| `jei.transfer` | Move a recipe into the open container | `JeiOps` |
| `kubejs.trace` | Trace KubeJS event handlers | `LiveKubejs` |
| `log.tail` | Recent log records | `LiveChannel` |
| `loot.roll` | Roll a loot table | `LiveQueries` |
| `machine.state` | Why a machine may not be running | `LiveMachines` |
| `mi.multiblock` | Modern Industrialization multiblock state (1.21.1 only) | `LiveMi` |
| `mi.pipe` | Modern Industrialization pipe connections (1.21.1 only) | `LiveMi` |
| `mi.power` | Power a Modern Industrialization machine (1.21.1 only) | `LiveMi` |
| `neosync.graves` | Graveless graves | `LiveNeoSync` |
| `neosync.shells` | NeoSync shells | `LiveNeoSync` |
| `neosync.sync` | Sync to a NeoSync shell | `LiveNeoSync` |
| `options.set` | Set client options | `LiveWindow` |
| `player.attack_block` | Start breaking a block | `LivePlayer` |
| `player.attack_entity` | Attack an entity | `LivePlayer` |
| `player.break_block` | Break a block | `LivePlayer` |
| `player.frame_block` | Frame a block with the camera | `LivePlayer` |
| `player.inventory` | The player's inventory | `LivePlayer` |
| `player.inventory_list` | List saved inventory snapshots | `LivePlayer` |
| `player.inventory_move` | Move a stack between slots | `LivePlayer` |
| `player.inventory_restore` | Restore an inventory snapshot | `LivePlayer` |
| `player.inventory_save` | Save an inventory snapshot | `LivePlayer` |
| `player.look_at` | Turn the player's head | `LivePlayer` |
| `player.set_slot` | Set or select a slot | `LivePlayer` |
| `player.teleport` | Move the player | `LivePlayer` |
| `player.use_entity` | Right-click an entity | `LivePlayer` |
| `player.use_item` | Use the held item in the air | `LivePlayer` |
| `player.use_on_block` | Right-click a block | `LivePlayer` |
| `quests.claim` | Claim quest rewards | `LiveQuests` |
| `quests.create_object` | Create a quest book object | `LiveQuestEdits`, `LiveQuests` |
| `quests.delete_object` | Delete a quest book object | `LiveQuestEdits`, `LiveQuests` |
| `quests.edit_object` | Edit a quest book object | `LiveQuestEdits`, `LiveQuests` |
| `quests.flush` | Save unsaved quest changes | `LiveQuests` |
| `quests.move_object` | Move a quest book object | `LiveQuestEdits`, `LiveQuests` |
| `quests.open` | Open the quest screen at an object | `LiveQuests` |
| `quests.read` | Read the quest book | `LiveQuestEdits`, `LiveQuests` |
| `quests.reload` | Reload the quest book | `LiveQuests` |
| `quests.rewards` | Read quest rewards | `LiveQuests` |
| `quests.set_text` | Set quest text | `LiveQuests` |
| `recipe.decode` | Try to decode a recipe JSON with the game's codec | `LiveOps` |
| `recipes.find` | Search the loaded recipes | `LiveInspect` |
| `registry.query` | Entries of a registry | `LiveRegistry` |
| `resources.reload` | Reload resource packs | `LiveDrive` |
| `screen.click_slot` | Click a container slot | `LiveScreens` |
| `screen.click_widget` | Click a widget | `LiveScreens` |
| `screen.close` | Close the screen | `LiveScreens` |
| `screen.contents` | What is on the screen | `LiveScreens` |
| `screen.drag` | Drag the mouse | `LiveScreens` |
| `screen.fit` | Fit of the screen at other sizes | `LiveScreens` |
| `screen.hover` | Hover a point or slot | `LiveScreens` |
| `screen.key` | Press a key | `LiveScreens` |
| `screen.mouse` | One mouse step | `LiveScreens` |
| `screen.scroll` | Scroll the wheel | `LiveScreens` |
| `screen.tooltip` | Tooltip lines | `LiveScreens` |
| `screen.type` | Type text | `LiveScreens` |
| `screenshot` | A PNG of the current frame | `LiveOps` |
| `server.join` | Join a multiplayer server | `LiveDrive` |
| `server.ticks` | Tick time and TPS | `LiveDrive`, `LiveTime`, `ServerLiveOps` |
| `showoff.capture` | Modpack Assistant offscreen render | `LiveAssistant` |
| `sounds.tail` | Recently played sounds | `LiveHud` |
| `sprite.read` | Animation data of an atlas sprite | `LiveInspect` |
| `status` | Companion status | `LiveOps`, `ServerLiveOps` |
| `structure.arm` | Arm a structure generation trace | `LiveInspect` |
| `structure.at` | Structures at a position | `LiveInspect` |
| `structure.trace` | Trace structure generation | `LiveInspect` |
| `ticks.freeze` | Freeze game ticks | `LiveTime` |
| `ticks.step` | Step a number of ticks | `LiveTime` |
| `ticks.unfreeze` | Resume ticks | `LiveTime` |
| `wait.ticks` | Wait for server ticks | `LiveTime` |
| `wait.until` | Poll a value until a comparison holds | `LiveTime` |
| `window.resize` | Resize the window | `LiveWindow` |
| `world.create` | Create a world | `LiveDrive`, `LiveWorlds` |
| `world.created` | Progress of world creation | `LiveDrive`, `LiveWorlds` |
| `world.leave` | Save and quit to the title screen | `LiveDrive`, `LiveWorlds` |
| `world.open` | Open a singleplayer world | `LiveDrive` |
| `worldgen.evaluate` | Evaluate worldgen fields | `LiveOps`, `WorldgenOps` |
| `worldgen.generate` | Generate chunks | `WorldgenOps` |
| `worldgen.progress` | Progress of a generation run | `WorldgenOps` |
