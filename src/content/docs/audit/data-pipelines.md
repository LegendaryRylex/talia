---
title: "Lens 2: Data pipelines"
description: "Audit findings on data pipelines: jar scan, index, tag and recipe resolution, icon render, worker jobs."
sidebar:
  label: "2. Data pipelines"
  order: 3
---

Data pipelines: jar scan, index, tag and recipe resolution, icon render, worker jobs. This page lists 41 findings, 28 of them added during the fix session. Every finding from the audit itself was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## High severity

### A2-001: A stopped icon or entity export leaves the manifest claiming the old one

**Status: fixed 2026-12-26 in both versions; compiled, not run in a game** · Severity high · Effort medium · Risk medium

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/IconCapture.java`
- Claim: Both exports delete their previous output when they start and only update the manifest on success, so pressing Stop leaves a manifest that reports a complete export whose files are gone or partial.
- Evidence: IconCapture.start clears icons/ and finish() skips updateManifest when stopped; EntityCapture.start clears entities/ and finish(false) returns before writing entities.json or the manifest, so the old entities.json points at deleted files. ExportFolder.updateManifest keeps earlier sections while the mod list is unchanged; app/src/main/services/packSetup.ts treats icons.complete === true as usable, and companion.ts reads fluid icons from icons/.
- Rule: expected practice: a cancelled job leaves the previous good output, or marks it gone
- Proposed change: Export into a staging folder and swap on success, as LayoutBook already does; otherwise drop the manifest section when the folder is cleared.

### A2-002: Trade export runs treasure-map trades 32 times each in the user's world

**Status: fixed 2026-12-26 in 1.21.1 (26.1.2 only reads trade set ids); compiled, not run in a game, and a described map row does not store its structure tag** · also lens 4 · Severity high · Effort small · Risk medium

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/TradeExport.java`
- Claim: On 1.21.1 the villager trade export calls every listing 32 times on the open world in one server task, so the cartographer map trades run structure searches and save new map data into that world.
- Evidence: TradeExport.sampleAll loops SAMPLES = 32 over every listing inside a single supplyAsync on the server executor. In the NeoForge 21.1.242 sources jar, VillagerTrades.TreasureMapForEmeralds.getOffer calls findNearestMapStructure(..., 100, true) and MapItem.create, which calls getFreeMapId and setMapData. The non-experimental TRADES table holds 3 such listings (ocean monument, woodland mansion, trial chambers), so up to 96 searches and up to 96 new maps per export. packSetup requests the "all" export, which includes trades, from whichever world is open. Stall length not measured.
- Rule: expected practice: an export only reads the game; it must not write into the player's save or hold the server thread for an unbounded time (the project conventions, Code rules, S1 keeps writes out of saves/)
- Proposed change: Do not call getOffer on TreasureMapForEmeralds (or any listing that creates saved data): describe it from its fields (cost, structure tag, uses, xp) and write one row. Slice the remaining listings across ticks as RecipeExport does.

### A2-003: Index tag table ignores replace and remove

**Status: fixed 2026-12-26; replace and remove in a tag file with load conditions are still ignored by the index** · Severity high · Effort medium · Risk medium

- Where: `app/src/main/core/index/packIndex.ts`
- Claim: The pack index unions every tag file's values and drops the replace flag and removals, so item details and tag counts can list members the game does not have.
- Evidence: readRecord keeps only data['values'] for a tag, and IndexMerger.add only adds to tagBuckets. core/tags/tagLayers.ts reads data['replace'] and removals for the resolver, but services/packIntelReader.ts (#tagData and the item detail query on tag_entries) reads the index tables, which have lost both.
- Rule: FEATURE_SPEC.md goals: tag resolution with replace/remove honoured; expected practice: two views of one tag in the same app must agree
- Proposed change: Make the index take tag membership from the layered tag resolver, or keep replace and remove in the scan record and apply them in IndexMerger.

### A2-004: Tag and recipe analysis ignores 26.1.2 never and registered conditions

**Status: fixed 2026-12-26** · Severity high · Effort small · Risk low

- Where: `app/src/main/core/tags/tagResolver.ts`
- Claim: On a 26.1.2 pack the condition evaluator treats neoforge:never and neoforge:registered as true, so removed or absent-item recipes and tag files are analysed as loaded.
- Evidence: versionTables.ts sets 26.1.2 conditions.never = 'neoforge:never' and itemExists = 'neoforge:registered' (field 'value'); TagCatalog.evaluateCondition handles only 'false' and 'item_exists' (reading cond['item']) and returns true in its default branch. TALIA's own recipeRemoval.ts writes profile.conditions.never, and packAnalysis.ts #loads asks this evaluator whether a recipe loads. TagCatalog is constructed without a profile; test/tagResolver.test.ts covers only neoforge:false. Read from code, not run against a pack.
- Rule: the project conventions, Code rules: every condition id comes from versionTables.ts; a version dialect is never inferred inside a feature
- Proposed change: Pass the profile's condition ids and itemExistsField to TagCatalog and match against them; add a 26.1.2 test with never and registered.

### A2-016: A second Save of the economy settings writes over outside changes

**Status: fixed 2026-12-28** · Severity high

- Where: `app/src/renderer/src/views/trading/EconomySettingsView.tsx`
- Claim: After a Save was refused because the file had changed on disk, a second Save wrote the values held in the form over the outside changes.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Block Save while `changed` is set, or merge only user-edited keys onto the fresh values.

### A2-025: Pack lang does not override mod names

**Status: fixed 2026-12-28: names follow the game pack order** · Severity high

- Where: `app/src/main/core/index/packIndex.ts`
- Claim: Names from the pack lost to names from mods, so KubeJS lang did not change what was shown.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Let pack-root lang overwrite earlier entries.

### A2-032: The tag resolver drops item ids on 1.21.1

**Status: fixed 2026-12-28** · Severity high

- Where: tag resolver item layout
- Claim: On 1.21.1 the tag resolver dropped 976 item ids, because a mod that shipped an item definition file was treated as using the newer item layout.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Take the item layout from the version table.

## Medium severity

### A2-005: Icon export reports complete after failed batches or writes

**Status: fixed 2026-12-26 in both versions; compiled, not run in a game** · Severity medium · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/IconCapture.java`
- Claim: A batch that fails to read back is skipped, a PNG that fails to write is still counted, and the export is still recorded as complete.
- Evidence: tick() logs the error and calls advance(captured.size()); write() does written++ before the asynchronous write can fail; finish() sets complete = (stoppedBecause == null) with no failure count.
- Rule: the house error handling standard: an error is caught, logged and turned into a message the user can act on
- Proposed change: Count failed batches and writes, set complete false when any occurred, and put the count in the outcome message.

### A2-007: Jar audit inputs, including every mod class, are rescanned on each launch

**Status: fixed 2026-12-26; 14.7 s scanned against 150 ms from the store on a 533-jar pack** · also lens 5 · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/audit/auditInputs.ts`
- Claim: The jar half of the audit inputs depends only on the jars but is kept in memory only, so every app launch reads and decompresses all loot, data and class entries again.
- Evidence: collectJarAuditInputs decodes every .class entry of every mod jar (codeStringsOf) and reads recipe and data files; services/packAnalysis.ts #auditInputs caches the promise in #auditJars keyed by packRoot|builtAt and writes nothing to disk. a performance check script index.(pack).scratch.auditsMs has a 9,910 ms median for the whole audit pass (the jar scan's share is not separated). The cost on a hard disk is higher than that warm-cache figure.
- Rule: expected practice: derived facts from unchanged files are cached on disk under the data root
- Proposed change: Store the JarAuditInputs under &lt;data&gt;/cache keyed by the jar list with sizes and mtimes, ideally per jar so one changed mod rescans only itself.

### A2-008: Mod ids are re-read from every jar by several callers

**Status: fixed 2026-12-26; 1,910 ms then 63 ms on 533 jars** · also lens 5 · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/index/modIds.ts`
- Claim: The index already stores mod ids, yet the asset stack, tag layers, overrides and a worker task each open every mod jar again to recompute them, and the index scan itself opens each changed jar twice.
- Evidence: Callers found by grep: render/assetStack.ts, tags/tagLayers.ts, services/overrides.ts, workers/tasks.ts and index/packIndex.ts scanJar, which calls withJarLayers(path) and then readInstalledModIds([path]), a second central-directory read. The reference pack in a performance check script has 533 jars.
- Rule: expected practice: one pipeline stage computes a fact and later stages read it
- Proposed change: Read mods.toml from the already open outer archive in scanJar, and pass the index mods map (or a cache keyed by jar stamp) to the other callers.
- Speed-up argued from complexity, not measured.

### A2-009: Index item names never read resource packs

**Status: fixed 2026-12-28: names come from the resource packs enabled in options.txt, in its order** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/index/packIndex.ts`
- Claim: A pack that renames items or adds lang through a resource pack still shows the mod names in the index.
- Evidence: packDataRoots returns datapacks, kubejs and world datapacks only; a grep of app/src/main for resourcepacks finds no lang overlay on the index (services/shops.ts #packLang reads resourcepacks on its own). Whether a given resource pack is enabled in game was not checked.
- Rule: expected practice: names shown for a pack should be the names the game shows
- Proposed change: Add the resource packs the pack enables as asset-only roots that win over mod lang, and have the shop view use the same lookup.

### A2-010: Unreadable lang, tag and jar entries are dropped without a log line

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/index/packIndex.ts`
- Claim: A lang or tag file that fails to read or parse, an unopenable embedded jar and an unreadable mods.toml vanish from the index with no log record and no entry in skipped.
- Evidence: packIndex.ts readRecord returns null from the lang and tag catch blocks; ScanWriter.take uses .catch(() =&gt; null) for models and guides; jar/jarLayers.ts has `catch { continue }` for embedded jars; index/modIds.ts has two bare `catch { continue }` blocks. Only a whole unreadable jar is logged (scanJar).
- Rule: the house logging standard, What to log (every swallowed error at warn); the project conventions Logging (skipped or unreadable inputs)
- Proposed change: Log each at warn with jar and entry path, and collect them into the scan's skipped list so the UI can count them.

### A2-011: Broken worldgen JSON is dropped at debug level and a lower layer is used

**Status: fixed 2026-12-26** · also lens 9 · Severity medium · Effort small · Risk low

- Where: `app/src/main/core/worldgen/worldgenPack.ts`
- Claim: A worldgen file, pack.mcmeta or mod manifest that cannot be read or parsed is logged only at debug, so it never reaches debug.log and the preview silently uses whatever the layers below provide.
- Evidence: worldgenPack.ts: put() returns after log.debug on a parse failure, so data[kind][id] keeps the earlier layer's file; layerMods() and folderLayer() do the same, and PackReport carries only builtIn and skipped overlays. packLayers.ts readPackMeta() and readFolderPackMeta() also use log.debug, which silently drops that pack's overlays. the house logging standard says debug.log takes info and up.
- Rule: the house logging standard, What to log: every swallowed error at warn; the project conventions, Logging: debug.log records skipped or unreadable inputs
- Proposed change: Log these at warn with the file and error, and add the unreadable files to PackReport so the worldgen view shows a note or a problem for them.

### A2-019: Replace and remove are ignored in a tag file with load conditions

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/main/core/index/packIndex.ts`
- Claim: The index ignored replace and remove in a tag file that had load conditions.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Evaluate the conditions and apply replace and remove when they hold.

### A2-024: A tag file with comments is dropped by the index

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/main/core/index/packIndex.ts`
- Claim: The index dropped a tag file that contained comments.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Parse with the lenient reader the game's format allows, after checking what the game accepts.

### A2-026: KubeJS assets are ignored when there is no KubeJS data folder

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/main/core/index/packIndex.ts`
- Claim: The index ignored kubejs/assets when kubejs/data did not exist.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Add the root when either folder exists.

### A2-027: A second crash can lose the text of a kept document

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/main/services/recovery.ts`
- Claim: A kept document that was edited without being restored could lose its kept text after a second crash.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Unit test that sequence; keep both texts for one uri.

### A2-029: The loot audit overstates the chance of a repeated item

**Status: fixed 2026-12-28** · Severity medium

- Where: `app/src/main/mcp/packTools.ts`
- Claim: The MCP loot audit gave too high a chance when an item was in several entries.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Compute per pool, where entries are mutually exclusive draws, in the odds core.

### A2-031: The pack index parity check reports mismatches

**Status: fixed 2026-12-28: every difference is classified and the scripts end clear** · Severity medium

- Where: `parity/pack_index.py`
- Claim: The pack index parity check reported mismatches in recipes, tags, mods and startup script names.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Run it and file each difference.

### A2-033: Some recipes show a modifier or entity as their output

**Status: fixed 2026-12-28** · Severity medium

- Where: recipe output reading
- Claim: Some recipes showed a modifier, gene or entity as their output.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Do not count modifier-like fields as items.

### A2-034: A tag in a load condition is read as an ingredient

**Status: fixed 2026-12-28** · Severity medium

- Where: recipe ingredient reading
- Claim: A tag named in the load condition of a recipe was read as an ingredient, which reported dead recipes that were not dead.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Leave load conditions out of the ingredients.

### A2-035: Recipes whose load conditions fail are listed

**Status: fixed 2026-12-28** · Severity medium

- Where: recipe indexing
- Claim: Recipes that the game does not load were still listed.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Skip them for the standard load conditions, as the game does.

### A2-036: Tag files with load conditions are skipped

**Status: fixed 2026-12-28** · Severity medium

- Where: tag resolver
- Claim: The tag resolver skipped tag files that had load conditions, although the game ignores conditions on tag files.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Read the file and ignore its conditions.

### A2-038: Tag remove misses items added through another tag

**Status: fixed 2026-12-28** · Severity medium

- Where: tag resolver
- Claim: A tag remove did not take out items that arrive through a reference to another tag.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Apply remove to referenced items too.

## Low severity

### A2-013: Command report is regenerated whenever another launcher's jar is opened

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/commands/gameReport.ts`
- Claim: The report cache is one folder per game version but its stamp is the jar's modification time, so two launchers' copies of the same version invalidate each other.
- Evidence: #files() keys the cache by version name; cached() compares stamp.mtime with the current jar's mtime. Two installs of one version have equal bytes but different mtimes, so switching between their instances reruns the game's data generator (up to the 300 s timeout). The work folder &lt;version&gt;.work is also shared while #pending is keyed by jar path. Not measured.
- Rule: expected practice: a cache is keyed by content, not by where the file happens to sit
- Proposed change: Stamp the jar's size plus a content hash (or the version file's client sha1) and key pending jobs by version.

### A2-014: World scan misses dimensions whose id path contains a slash

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/world/worldScan.ts`
- Claim: A dimension saved at dimensions/&lt;namespace&gt;/&lt;a&gt;/&lt;b&gt; is not listed, because only one folder level below the namespace is checked.
- Evidence: describeWorld() calls addDimension on dimensions/ns/name only, and addDimension keeps it only when that folder itself holds a chunk folder or NBT files; placeRegionFile() also names a dimension only when the relative path has exactly 3 parts. Not checked: whether any instance on this machine has such a dimension.
- Rule: expected practice: a resource location path may contain slashes, so the world tree should list every dimension the save holds
- Proposed change: Walk below the namespace folder until a folder holds region, entities or poi, and use the relative path as the dimension path in both functions.

### A2-015: A half-copied recipe layout export is never copied again

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/recipeLayouts.ts`
- Claim: If copying the export fails or the app closes midway after layouts.json landed, later loads see a matching exportedAt and skip the copy, so missing drawings stay missing until the game exports again.
- Evidence: recipeLayouts.ts #load decides whether to copy only by comparing exportedAt inside the copied layouts.json; cpSync copies the folder directly into the target, and the catch branch leaves whatever was copied. #image then returns null for a missing PNG.
- Rule: the house data and schemas standard, "Writes" (atomic)
- Proposed change: Copy into a temporary folder and rename it to the target once complete, or write a completion marker last.

### A2-017: An unreadable record of running games is overwritten

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/main/services/devClients.ts`
- Claim: When the file of running game processes could not be read, a later save replaced it with the records held in memory.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Call moveAside on the file when it cannot be parsed, as other stores do.

### A2-018: Rewriting the structure sample index drops entries it cannot read

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/main/services/structureLibrary.ts`
- Claim: Entries in the structure sample index that did not match the expected shape were lost when the index was rewritten.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Carry unparsed entries through the rewrite.

### A2-020: The index does not read a generated data pack cache

**Status: fixed 2026-12-28: the cache is read below the pack folders when the mod that makes it is installed** · Severity low

- Where: `app/src/main/core/index/packIndex.ts`
- Claim: The index did not scan the dynamic-data-pack-cache folder, so a few tags differed from the game in one pack.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Add the cache as a data root when present, after measuring its load order.

### A2-021: The second client config copy follows a folder link

**Status: fixed 2026-12-28: the config is copied and never relinked, so it cannot write into the first client** · Severity low

- Where: `app/src/main/services/secondClient.ts`
- Claim: Copying the config for a second client followed a junction inside the config folder and copied it as a real folder.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Decide whether to copy or relink; then pin it with a test.

### A2-023: Two ways of saving the issue store can race

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/main/services/issueStore.ts`
- Claim: The plain save and the background save of the issue store could run over each other.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Serialise both through one queue.

### A2-028: Old history blobs are never swept while a journal backup exists

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/main/services/editHistory.ts`
- Claim: While a backup of the history journal existed, unused history blobs were never removed.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Sweep blobs that no journal, current or aside, refers to.

### A2-030: Four settings fall back with no notice

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/shared/settings.ts`
- Claim: Four settings went back to their defaults without telling the user.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Report caught values through the same load notice.

### A2-037: A tag file with no values still removes entries

**Status: fixed 2026-12-28** · Severity low

- Where: tag resolver
- Claim: A tag file with no values list still had its remove list applied, although the game rejects such a file.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Reject the file.

### A2-039: Saving economy settings corrupts a key=value file

**Status: fixed 2026-12-28** · Severity low

- Where: economy settings save
- Claim: Economy settings saved a key=value file in a corrupted form.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Write the file in its own format.

### A2-040: Jar folders count as mods and linked jars are missing

**Status: fixed 2026-12-28** · Severity low

- Where: mod scan
- Claim: A folder named like a jar in the mods folder counted as a mod, and linked jars were missing from the library.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Count only files, and follow linked jars.

### A2-041: Items with nested model names are missing from the item list

**Status: fixed 2026-12-28: item models in subfolders are listed; a 1.21.1 reference pack gains 3,133 items, 3,131 of them in the game's own export** · Severity low

- Where: index item list
- Claim: The index item list skips nested model names, so items such as chisel:amber/amber are missing. The reference tool skips them too.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Include nested model names.

### A2-042: Leftover item models count as items on 26.1.2

**Status: fixed 2026-12-28: on 26.1.2 a model with no item definition counts only when the item has a name; 546 leftovers go and no exported item is lost** · Severity low

- Where: index item list
- Claim: On 26.1.2 the index still counts leftover files under models/item as items.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Take the item list from the layout of that version only.

### A2-043: A tag with a missing required entry keeps its other members

**Status: fixed 2026-12-29 by decision: the tag keeps its members and says the game drops it and which entry is missing, marked as a guess when the game has not exported its registry; index_tags_resolve returns the same** · Severity low

- Where: tag resolver
- Claim: The game drops a whole tag when a required entry is missing, but TALIA keeps the other members.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Drop the tag as the game does.

### A2-044: Some zip packs are put in the wrong order

**Status: fixed 2026-12-28: a resource pack below the mods no longer overrides a mod's names, and zip overlays are read** · Severity low

- Where: resource pack ordering
- Claim: A zip pack with overlays, or one listed below the mods entry, is ordered as an ordinary pack above the mods.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Read overlays and the position of the mods entry.

### A2-045: Icons ignored the resource packs turned on in the game's options

**Status: fixed 2026-12-29; checked in the built app with a pack that recolours one item: the icon follows the pack on, off, back on and after an edit. A pack change shows after Reindex Pack, not by itself. Left: on 1.21.1, when a zipped pack is listed below the mods, item names still rank KubeJS assets above the mods while icons rank them below as the game does; mod against mod order and pack filters are not covered. By decision on 2026-12-30, Override in pack no longer refuses a copy of a mod's asset into kubejs, since that folder loads above the mods** · Severity medium

- Where: `app/src/main/core/render/assetStack.ts`, `app/src/main/core/index/resourcePacks.ts`, `app/src/main/services/overrides.ts`
- Claim: Icon rendering left out the resource packs under the pack's resource pack folder, three places ranked asset sources in three different orders, and the Override in pack message said KubeJS assets load below every mod, which is false.
- Evidence: Measured on 2026-12-29 from the KubeJS, loader and client jars of both versions: KubeJS file assets sit just above the highest zipped pack, the packs listed in options.txt apply in list order with later ones on top, and the mods sit above every listed pack when the list does not name them. On 26.1.2 mod jars are zip packs too. Found during the fix session, not by the audit.
- Proposed change: Use one measured order for icons, names, guides and quest themes, honour the enabled packs in icons, and take the false reason out of the message.
