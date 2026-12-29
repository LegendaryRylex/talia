---
title: "Lens 3: Repeated code"
description: "Audit findings on repeated code and features that belong in one shared core package."
sidebar:
  label: "3. Repeated code"
  order: 4
---

Repeated code and features that belong in one shared core package. This page lists 87 findings, 2 of them added during the fix session. Every finding from the audit itself was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## Medium severity

### A3-001: The two companion version trees are mostly the same code, kept twice

**Status: fixed 2026-12-28: 92 Java files and the lang file exist once, in three slices each checked in game on both versions; the 44 pairs left are the per-version layer, the mixins and four files that differ by 29 to 97 percent, each with its reason written down** · Severity medium · Effort large · Risk medium

- Where: `app/companion/common.gradle`
- Claim: The 1.21.1 and 26.1.2 companion trees hold two copies of most classes although a shared source folder is already compiled into both.
- Evidence: Own difflib script over src/main/java: 1.21.1 has 96 files and 20,496 lines, 26.1.2 has 93 files and 19,326 lines; all 93 26.1.2 names exist in 1.21.1. 20 pairs are byte-for-line identical, 66 are at least 90% the same, 76 once ResourceLocation/Identifier and GuiGraphics renames are normalised; 18,010 lines match. LiveQuests (380 lines) and ReviewController (372) differ by one line each, LiveNeoSync (212), LiveKubejs (276), LiveReload, LiveComputer and ReviewTimeline not at all.
- Rule: expected practice: one copy of shared behaviour; every live-op fix today has to be made twice and can drift
- Proposed change: First move the 20 identical files into companion/shared (no code change). Then isolate version differences behind small per-version adapter classes (as Dimensions and KeybindCategory already do) or generate one tree from the other at build time, and move the near-identical classes over.
- Shared home: app/companion/shared/src/main/java, already added to both builds by common.gradle; version differences behind a per-version adapter class in each tree

### A3-002: The two companion trees hold 93 paired files that are 93% identical

**Status: fixed 2026-12-28: see A3-001** · Severity medium · Effort large · Risk medium

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveScreens.java`
- Claim: Almost the whole companion exists twice, once per game version, so every fix and feature is written and built twice.
- Evidence: Compared every .java file present in both neoforge-1.21.1 and neoforge-26.1.2 with a line diff (difflib): 93 pairs, 18,010 of the 19,326 lines in the 26.1.2 tree are matched in the 1.21.1 tree, and 67 pairs are at least 90% identical. Fully or all but one line identical: LiveKubejs (276), LiveNeoSync (212), LiveCarryOn (169), LiveComputer (167), LiveAe2Inventories (113), ReviewTimeline (111), LivePneumatic (63), LiveAe2Storage (60), UseWatch (57), LiveQuests (379 of 380). common.gradle already compiles ../common and ../shared into both builds.
- Rule: expected practice: one copy of logic that does not differ by version, so a fix cannot land in one version and be missed in the other
- Proposed change: First move the identical files to companion/shared. Then, for the files that differ only in renamed game types and calls (resource ids, block capabilities, GUI drawing), put a small per-version adapter class in each tree and move the logic to shared.
- Shared home: app/companion/shared (already a source root of both builds); interface: one adapter class per version tree exposing the calls that were renamed between versions.

### A3-003: Three mod-manifest readers disagree about which mods are installed

**Status: fixed 2026-12-26; content sync still reads the other manifest kinds too** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/contentSync/installedMods.ts`
- Claim: Installed mod ids are read three different ways, and the one behind the index and tag audits skips bundled jars.
- Evidence: core/contentSync/installedMods.ts parses TOML, follows a redirected manifest, reads jar-in-jar and fabric.mod.json. core/index/modIds.ts readInstalledModIds scans the outer jar's TOML with a regex only and is used by packIndex, assetStack and tagLayers, so tagFindings' 'mods that are not installed' does not see bundled mods. core/mods/modManifest.ts is a third parser with its own MOD_TOML_NAMES. The TOML name list is declared three times.
- Rule: expected practice: one reader for one file format, so features cannot disagree on a fact
- Proposed change: Make every consumer of installed ids use the one manifest reader, including bundled jars.
- Shared home: app/src/main/core/mods: installedModIds(jarPaths, { bundled: true }): Promise&lt;Map&lt;string, string&gt;&gt; built on modManifest.ts

### A3-005: Mod ids are read from jars by two separate manifest readers

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk low

- Where: `app/src/main/core/mods/modManifest.ts`
- Claim: modManifest.ts and contentSync/installedMods.ts each open every jar and parse mods.toml, and they find bundled jars by different rules.
- Evidence: modManifest matches META-INF/jarjar/ plus paths named in jarjar/metadata.json; installedMods matches META-INF/(jarjar|jar-jar)/ only, ignores metadata.json, follows a linked manifest file (manifestText) and reads fabric.mod.json. A jar bundled outside those folders is listed by one and missed by the other.
- Rule: expected practice: one reader per file format, so two views cannot disagree about which mods are installed.
- Proposed change: Give core/mods one reader (ids, bundled jars, cache by size and mtime) and have contentSync and keybinds use it.
- Shared home: app/src/main/core/mods: readJarIds(jarPath) and the existing readJarModsManifest sharing embeddedJarPaths

### A3-006: Two readers of the quest SNBT dialect disagree on comments and escapes

**Status: fixed 2026-12-26; 7 of 5,479 quest files on this machine read differently, all matching the game's parser** · also lens 9 · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/quests/questSnbt.ts`
- Claim: The quest views and checks parse with one SNBT reader and the editor with another, and they accept different files and give different strings.
- Evidence: Scratch run on the same text: with a '// note' line readQuestSnbt threw "unexpected '/' at line 2" while parseQuestDoc accepted it; for "a\nb" the first returned backslash-n and the second a newline. questSnbt also has no '=' key separator, which questDoc accepts. questBook.ts uses the first, questEdit.ts, rewardTableEdit.ts, configText.ts and shops.ts the second. questBook also reads JSON5 with the json5 package while questDoc has its own Json5Reader.
- Rule: expected practice: one parser per file format, so what is shown, checked and saved is the same text.
- Proposed change: Derive the plain QuestValue from parseQuestDoc's tree (keeping line positions) and delete the second reader.
- Shared home: app/src/main/core/quests/questDoc.ts: parseQuestDoc(text, format) plus a toPlain(node) helper and node positions

### A3-007: Three separate software rasterisers in the render folder

**Status: closed 2026-12-28 as refuted: the three rasterisers work on different pixel formats** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/render/structureShot.ts`
- Claim: Entity portraits, structure shots and model icons each carry their own triangle or quad rasteriser, z-buffer and vector helpers.
- Evidence: entityPortrait.ts (drawTriangle, downsample, dot, cross, normalize), structureShot.ts (drawTriangle, downsample, sub, dot, cross, unit), modelIcon.ts (drawQuad, rotation matrices); geckoRig.ts has its own 3x4 matrices besides. Both downsample functions are the same alpha-weighted box filter.
- Rule: expected practice: one rasteriser, so a sampling or depth fix is made once
- Proposed change: Extract a small module for vectors, triangle fill with a shader callback, and supersample downsampling.
- Shared home: app/src/main/core/render/softRaster.ts: fillTriangle(target, depth, points, shade), downsample(frame, factor)

### A3-008: NeoForge load conditions are evaluated by two different evaluators

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/core/tags/tagResolver.ts`
- Claim: The tag catalog and the worldgen pack layers each interpret data load conditions, one with hard-coded names and one with the version table ids.
- Evidence: tags/tagResolver.ts evaluateCondition strips 'neoforge:' and switches on mod_loaded, not, and, or, false, tag_empty, item_exists and one mod condition; worldgen/packLayers.ts holds() compares against rules.conditions from the profile and handles always, never, mod_loaded, not, and, or, returning the type name for anything else. An unknown condition is true in the first and reported as unknown in the second, so the two can answer differently for one file.
- Rule: the project conventions, Code rules: every condition id comes from versionTables.ts.
- Proposed change: One evaluator taking the profile condition ids and a facts object (mod loaded, tag members, item exists) and returning true, false or the unknown type.
- Shared home: app/src/main/core/conditions.ts: evaluateCondition(raw, ids, facts): boolean | string

### A3-009: The text-file undo for agent changes is written six times

**Status: fixed 2026-12-26; a seventh copy in mcp/live.ts was left** · Severity medium · Effort small · Risk low

- Where: `app/src/main/mcp/keybindTools.ts`
- Claim: keybinds_set, generators_write, skills_write, overrides_write, overrides_resolve and quests_delete each build their own drift and revert closures that compare content and put the earlier content back or remove the file, and they already differ.
- Evidence: keybindTools.ts keybindsSet, outputTools.ts generatorsWrite, skillTools.ts skillsWrite, modTools.ts overrides_write and overrides_resolve (two identical blocks) and questWrites.ts questsDelete. skills_write removes without the existsSync test the others make and returns the message with no file label; quests_delete skips files whose before is null.
- Rule: expected practice: one tested undo for one behaviour, so a fix reaches every write tool.
- Proposed change: Add fileUndo(deps, files) next to services/agentChanges returning AgentUndo, and call it from the six places.
- Shared home: app/src/main/services/agentChanges.ts: fileUndo(files, fs): AgentUndo

### A3-010: Draft and preset stores are written three times for the three builders

**Status: fixed 2026-12-26; command-recent.json keeps its own code** · Severity medium · Effort small · Risk medium

- Where: `app/src/main/services/commandLibrary.ts`
- Claim: The command, generator and trial spawner services each carry their own copy of the same draft store (file path, read, save, delete, write) and pack-or-user preset save.
- Evidence: services/commandLibrary.ts, services/generators.ts and services/spawnerStudio.ts each define #draftsFile, drafts, readDrafts, draftsFile, saveDraft, deleteDraft and #writeDrafts with the same bodies apart from the file name, the key field (target or id) and the warning text; only presetSlot.ts is shared. The copies have already drifted: generators reads through readText, the other two through readFileSync plus isMissing. The drafts defects filed per copy (overwrite of an unreadable file, non-atomic write) have to be fixed three times.
- Rule: expected practice: one store per storage rule, so a data-loss fix lands once.
- Proposed change: Add one builder store class taking the file name, the key of a draft and a label for logs, and use it from the three services; keep file names and formats as they are.
- Shared home: app/src/main/services/builderStore.ts: class BuilderDrafts&lt;T&gt; { read(): T[]; list(): T[]; save(draft: T): T[]; delete(key: string): T[] }

### A3-011: Temp-and-rename writing is re-implemented in many places, with mixed suffixes

**Status: fixed 2026-12-26; the workspace states write and the decompiler download keep their own rename on purpose** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/services/editHistory.ts`
- Claim: The atomic write is copied across services and other folders with more than four temp-file naming schemes, and only some copies remove the temp file on failure.
- Evidence: Search for renameSync( and await rename( across app/src/main. Suffixes differ: .tmp, .&lt;pid&gt;.tmp, .&lt;pid&gt;.talia.tmp, .&lt;pid&gt;.talia-tmp. fileWatch.ts ignoredChange skips only names ending .tmp, so the .talia-tmp files of files.writeBytes and contentSync.#writeLibrary pass the watcher's filter when written inside the pack.
- Rule: the house data and schemas standard, Writes: atomic
- Proposed change: One helper (sync and async) used by every writer, with one suffix the watcher ignores and cleanup on failure.
- Shared home: app/src/main/core (for example core/atomicWrite.ts): writeFileAtomic(file, data) and writeFileAtomicAsync(file, data)

### A3-012: Two exported isInside functions take their arguments in opposite order

**Status: fixed 2026-12-26; the renderer's own containment check was left** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/files.ts`
- Claim: Path containment is written at least six times, and the two exported versions share a name but swap parent and child.
- Evidence: services/files.ts exports isInside(parent, child) (true for the folder itself) and services/dataMove.ts exports isInside(child, parent) (false for the folder itself). Both take two strings, so a wrong import compiles. Further copies: workspaces.ts holdsPath, shops.ts inside, storageBudget.ts inside (string prefix), mcp/endpoints.ts within, mcp/liveAssistant.ts inside and the renderer's OutsideBar.tsx insidePack. The relative-path copies that test startsWith('..') also reject a child folder whose name begins with two dots. The filed finding on path folding covers normalising, not containment.
- Rule: expected practice: one tested containment check, because write and scope guards rest on it.
- Proposed change: One isInside(parent, child, { orSelf }) with tests, in core, and delete the others.
- Shared home: app/src/main/core/paths.ts: isInside(parent: string, child: string, options?: { orSelf?: boolean }): boolean

### A3-013: A missing pack.mcmeta is created by five separate pieces of code

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/services/overrides.ts`
- Claim: Five write paths each decide the path, content and formatting of the pack.mcmeta for a pack folder TALIA creates.
- Evidence: services/generators.ts builds it twice (missingDataPackMeta and again inside the write preview), services/overrides.ts #meta, services/questImagery.ts #place and services/spawnerStudio.ts each build it again. generators.ts (both) and spawnerStudio.ts format with formatJson, overrides.ts and questImagery.ts with JSON.stringify(.., null, 2) plus a newline; the two in generators.ts build from the generator definition and the other three from packMetaInitial.
- Rule: the project conventions, Code rules: version dialect and generated output come from one source.
- Proposed change: One function returning { path, rel, text } or null for a pack folder and kind, used by all five.
- Shared home: app/src/main/core/generators/packMeta.ts: missingPackMeta(root, folder, pack, profile): { path, rel, text } | null

### A3-015: Quest edits and reward tables each carry the same guarded save pipeline

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk medium

- Where: `app/src/main/services/rewardTables.ts`
- Claim: The sequence that refuses, syncs with the running game, rewrites, reloads and reports is copied between the two quest services, including the per-file write loop.
- Evidence: services/questEdits.ts and services/rewardTables.ts both loop view.files through files.refusal, test isQuestWorldRefusal with questSync.ready, flush, re-run the ops, compare stamps, call files.withQuestSync, call questSync.reload and log the same counts; their #write methods are line for line the same. A change to the write guard (safety rules on config/ftbquests) has to be made twice.
- Rule: expected practice: a safety-rule write path exists once (the project conventions, Code rules, safety rules are product constraints).
- Proposed change: Move the apply sequence and the write loop into one function that takes the view builder and returns the common result fields.
- Shared home: app/src/main/services/questSave.ts: saveQuestFiles({ files, questSync, rebuild, stamp }): Promise&lt;{ written, removed, failures, refused, note }&gt;

### A3-016: Three separate three.js viewport setups with their own disposal

**Status: fixed 2026-12-28: the scene and model viewers use the shared viewport** · Severity medium · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/nbt/StructureView.tsx`
- Claim: The scene viewer, the structure viewer and the worldgen mesh each set up and tear down a WebGL renderer, camera, orbit controls and resize observer on their own, and the colour helpers beside them have drifted.
- Evidence: SceneView.tsx, nbt/StructureView.tsx and worldgen/WorldgenMesh.tsx each call new THREE.WebGLRenderer, setPixelRatio, new OrbitControls, new ResizeObserver, controls.dispose and renderer.dispose, with three separate geometry/material dispose walkers (inline, disposeGroup, dispose). hashColour exists in SceneView.tsx (saturation 0.35, lightness 0.55) and again in StructureView.tsx (0.45, 0.6), and services/entityPortraits.ts has a third. The tint table is held as hex in StructureView.tsx and as floats in core/render/structureShot.ts.
- Rule: expected practice: one owner for GPU resource lifetime, so a context-loss or leak fix lands once.
- Proposed change: A useThreeViewport hook owning renderer, camera, controls, resize and disposal; move hashColour and the tint table to app/src/shared.
- Shared home: app/src/renderer/src/views/three/useThreeViewport.ts: useThreeViewport(host) returns { renderer, camera, controls, scene, render }; app/src/shared/tints.ts

### A3-017: Fixtures manifest is loaded and re-declared in about thirty test files

**Status: fixed 2026-12-27; a missing fixture skips with a reason** · Severity medium · Effort medium · Risk low

- Where: `app/test/corpus/worldgenTuning.test.ts`
- Claim: Each machine-local test reads the manifest itself and declares its own partial zod schema, so no single place checks that referenced files exist.
- Evidence: 30 files read TALIA_FIXTURES or TALIA_CORPUS, each with its own rules for what to skip.
- Rule: expected practice: one loader owns a shared fixture format and its skip rules
- Proposed change: Add one loader with the full manifest schema and a helper that skips on a missing or drifted path.
- Shared home: app/test/corpus/fixtures.ts: loadManifest(), fixtureFor(profile), skipUnlessPresent(ctx, path, sha256?)

### A3-021: The game socket client is re-implemented 13 times in perf/

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk low

- Where: performance harness (dev only)
- Claim: Thirteen perf scripts each define their own ask() that reads live.json, opens a socket and sends the token, with differing timeouts and framing.
- Evidence: grep for '^(async )?(function ask(|def ask()' in a performance check script and *.py returns 13 definitions; some read until a newline appears, others until the buffer ends with one.
- Rule: expected practice: a protocol client has one owner
- Proposed change: Move the client into a performance check script (one .mjs and one .py) and import it; do the same for the repeated index-ready wait that lib/guides.mjs already exports as waitIndex.
- Shared home: a performance check script and a performance check script

### A3-091: Shops and quest themes read resource packs their own way

**Status: fixed 2026-12-28: names come from enabled packs first, then folder packs the game loads without listing, then mods** · Severity medium

- Where: `app/src/main/services/shops.ts`, `questThemes.ts`
- Claim: Shops and quest themes did not take their resource packs from the list the index uses.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Take the pack list from the index plan in both.

## Low severity

### A3-018: The write-tool test rig is copied across four MCP suites

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/mcpWrites.test.ts`
- Claim: mcpOutput, mcpOverrideResolve, mcpSkills and mcpWrites each build the same FileService, EditHistory and AgentChanges wiring by hand, so a constructor change has to be made in each of them, and in a fifth copy in mcpKeybinds.test.ts.
- Evidence: The EditHistory construction line is identical in the four files, each followed by the same FileService and an AgentChanges construction.
- Rule: the house baseline, reuse shared code over repeating it.
- Proposed change: Move the wiring into one test helper that takes the root and read-only flag and returns the services.
- Shared home: app/test/helpers.ts

### A3-019: Each suite writes its own make-folders-and-write-file helper

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/packIndex.test.ts`
- Claim: At least 13 test files define a local put/write/file helper that creates the parent folder and writes a fixture file, although test/helpers.ts is the shared home.
- Evidence: Grep for local put/write/file helpers over app/test; helpers.ts exports useTempDir, buildZip, runParsed and stubDeps but no file writer.
- Rule: the house baseline, reuse shared code over repeating it.
- Proposed change: Add one writer (root, relative path, data) to app/test/helpers.ts and use it from these suites.
- Shared home: app/test/helpers.ts

### A3-020: Suites hand-roll temp folders and some never delete them

**Status: fixed 2026-12-27** · also lens 9 · Severity low · Effort small · Risk low

- Where: `app/test/questSync.test.ts`
- Claim: questSync.test.ts and the S1 test in rewardTables.test.ts create temp folders and never remove them, and problemIgnores.test.ts removes its folders only when the assertions before pass, although helpers.useTempDir does create and cleanup.
- Evidence: questSync.test.ts and rewardTables.test.ts have a mkdtempSync and no rmSync; problemIgnores.test.ts calls rmSync at the end of the test bodies (lines 75 and 116).
- Rule: expected practice: tests clean up what they create through the shared helper
- Proposed change: Use useTempDir() from test/helpers in these suites.
- Shared home: app/test/helpers.ts (useTempDir)

### A3-022: Reflection helpers are re-implemented beside the shared Reflect class

**Status: closed 2026-12-28: the two remaining copies differ on purpose in how they match and what they return** · Severity low · Effort medium · Risk medium

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/GuideOps.java`
- Claim: Several classes walk the class hierarchy for fields and methods with their own code although common/Reflect does that.
- Evidence: GuideOps.field and call, ScreenParts.readField and invoke, and LiveKubejs.handlerField repeat the loops of Reflect.field and Reflect.call; BlockStores, JeiOps, LiveHud and others use Reflect.
- Rule: expected practice: shared helpers are used, not copied
- Proposed change: Use Reflect in GuideOps and ScreenParts, adding an optional-returning variant for the callers that want null.
- Shared home: app/companion/common Reflect: add Object fieldOrNull(target, name) and callOrNull(target, name)

### A3-023: Framebuffer readback with ABGR to ARGB conversion is copied three times

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/IconCapture.java`
- Claim: Three classes carry the same pixel loop over a NativeImage.
- Evidence: IconCapture.read, JeiCapture.read and LayoutExport.read share the bounds check and channel swap; LayoutExport adds the key colour step.
- Rule: expected practice: one helper for one conversion, so a version change is fixed once
- Proposed change: Add one Readback helper per profile (or in common with a pixel getter) and have the three call it.
- Shared home: app/companion/common: int[] Readback.argb(PixelSource source, int left, int top, int width, int height)

### A3-024: A second copy of the already-finished export run

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/LayoutExport.java`
- Claim: LayoutExport.stopped repeats Export.finished with only the complete flag changed.
- Evidence: Both return an anonymous Export.Run with empty tick and cancel, a fixed progress string and a fixed outcome.
- Rule: expected practice: one factory
- Proposed change: Add Export.stopped(message) beside Export.finished and delete the local copy.
- Shared home: app/companion/common Export: static Run ended(boolean complete, String message)

### A3-025: JEI category ranking and slot description are duplicated

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk medium

- Where: `app/companion/neoforge-1.21.1/src/main/java/app/talia/companion/LayoutExport.java`
- Claim: The rule that picks a recipe own JEI category, and the slot role and kind mapping, exist twice and must stay identical for captures and layouts to agree.
- Evidence: JeiCapture.rank and LayoutExport.rank apply the same 3/2/1/0 ranking (the capture one also takes a given type); JeiCapture.prepare and LayoutExport.measure build role and kind with the same expressions.
- Rule: expected practice: a product rule has one implementation
- Proposed change: Move rank, role name and slot kind into one JEI helper class used by both.
- Shared home: a JeiSlots helper beside JeiOps in each profile (or a shared source set): rank(category, typeId), role(view), kind(ingredients)

### A3-026: JEI slot position and framebuffer read helpers are copied between classes

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LayoutExport.java`
- Claim: Capture code repeats the same helpers inside one tree instead of sharing them.
- Evidence: slotRect with its reflective fallback is the same in JeiCapture and LayoutExport (26.1.2); a NativeImage region reader is written three times (IconCapture, JeiCapture, LayoutExport); the reflective type(name) lookup is in both LiveMi and LiveMiMultiblock and faceHit in both LivePlayer and LiveRemote (1.21.1).
- Rule: expected practice: one helper per behaviour
- Proposed change: Put one region reader, one slotRect and one faceHit(Level, ...) in a small helper class each tree already compiles.
- Shared home: a JeiSlots/FrameRead helper in each version tree (or companion/common for the pure pixel loop behind an IntBinaryOperator pixel source)

### A3-027: Client recipe comparison is unreachable in the 26.1.2 companion

**Status: fixed 2026-12-27** · also lens 6 · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveInspect.java`
- Claim: On 26.1.2 the client branch and compare() can never run because a non-null constant refuses the request first.
- Evidence: recipesFind throws when CLIENT_RECIPES_UNAVAILABLE != null, and that field is a non-null string constant; LiveInspectClient.access() and recipes() only throw. The branches after the check and compare() (lines 155 to about 207) are a carried-over copy of the 1.21.1 code.
- Rule: expected practice: code nothing calls is deleted, or wired up if it was meant to run, so the next change does not have to reason about it
- Proposed change: Refuse side client and both directly in the 26.1.2 file and delete compare(), access() and recipes().

### A3-028: Command result shaping is repeated between the client and headless live ops

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/ServerLiveOps.java`
- Claim: The headless command path rebuilds the same result object and status rule that the client command path builds.
- Evidence: LiveOps.sendCommand and ServerLiveOps.runCommand fill ran, success, result, lines, status and syntax_error with the same status expression, in both version trees (four copies of the expression).
- Rule: expected practice: one wire shape is built in one place.
- Proposed change: A static helper turning a Live.CheckedRun into the JSON answer, called by both.
- Shared home: Live.java in each tree: static JsonObject commandAnswer(CheckedRun checked)

### A3-029: Byte order mark stripping and file JSON reading are repeated at many sites

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/audit/auditInputs.ts`
- Claim: Reading a text or JSON file while tolerating a byte order mark is written out by hand across core, services and shared readers.
- Evidence: A search for the BOM character or 0xfeff finds more than twenty reading sites in app/src/main, for example auditInputs.ts, conventions.ts, themes.ts, guidePresets.ts (twice), packAnalysis.ts, rewardTables.ts, version.ts and questSnbt.ts; some use a regex, some charCodeAt. The four readJson copies in core/instances are filed separately.
- Rule: expected practice: one reader for text and JSON files, so encoding rules hold everywhere.
- Proposed change: Add stripBom and readJsonFile helpers in core and replace the inline forms.
- Shared home: app/src/main/core/text/read.ts: stripBom(text): string; readJsonFile(path): unknown

### A3-030: Economy config files are parsed by a second SNBT scanner with other comment rules

**Status: closed 2026-12-28: the second scanner works on file offsets and stays on purpose; a save defect in it is fixed** · Severity low · Effort medium · Risk medium

- Where: `app/src/main/core/economy/configText.ts`
- Claim: configText reads values through the quest document parser but locates them for writing with its own scanner.
- Evidence: core/economy/configText.ts readConfig uses parseQuestDoc from quests/questDoc.ts, while LayoutScan (skip, quoted, bare, value, list, compound) re-scans the same text for value spans. LayoutScan.skip treats only # as a comment; the questDoc reader blanks lines starting with // or #. The two can therefore disagree on a file with a // line. No such file was tried. The filed finding on two quest SNBT readers does not cover this third scanner.
- Rule: expected practice: one grammar for reading and for writing the same file.
- Proposed change: Have the questDoc reader record value start and end offsets and drop LayoutScan.
- Shared home: app/src/main/core/quests/questDoc.ts: parseQuestDoc(text, format) returning nodes with { start, end }

### A3-031: JSON helpers are written more than once inside core

**Status: fixed 2026-12-28; the two SNBT printers differ on purpose, one keeps the file's number spelling** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/economy/packShop.ts`
- Claim: Deep JSON equality, JSON-to-plain conversion and JSON-to-SNBT printing each exist twice.
- Evidence: packShop.ts plainOrRaw repeats economy/jsonText.ts plainOfJson case for case; sameJson exists in contentSync/jsonText.ts (recursive) and generators/jsonText.ts (canonical string); packShop.ts snbtOfJson and commands/textComponent.ts snbtOf both print a JSON value as SNBT with different number rules (only the first adds L to out-of-int integers).
- Rule: expected practice: one implementation per conversion, so a fix reaches every caller
- Proposed change: Use plainOfJson in packShop, keep one sameJson, and let both SNBT printers share one value printer.
- Shared home: app/src/shared/json.ts: sameJson(a, b) and toSnbt(value); plainOfJson stays in economy/jsonText.ts

### A3-032: Same BOM-tolerant readJson written four times in core/instances

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/instances/launchPack.ts`
- Claim: detectInstance, discoverInstances, launchPack and launcherLoader each define their own readJson, and isDir is repeated beside two of them; childDirs is repeated in index/packIndex.ts.
- Evidence: readJson in instances/detectInstance.ts, discoverInstances.ts, launchPack.ts and launcherLoader.ts; isDir in detectInstance.ts, discoverInstances.ts and index/packIndex.ts; childDirs in discoverInstances.ts and packIndex.ts.
- Rule: expected practice: shared file helpers live in one core module
- Proposed change: Move readJsonObject, isDir and childDirs into one core fs helper module.
- Shared home: app/src/main/core (next to fsErrors.ts): readJson(file), isDir(path), childDirs(path)

### A3-033: Three separate process listers in core/instances

**Status: fixed 2026-12-28; the game guard's process listing differs on purpose, it tolerates a failed listing** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/instances/launcherClose.ts`
- Claim: gameGuard, launcherClose and launcherLoader each spawn and parse their own PowerShell process query, two of them under the same name listProcesses.
- Evidence: instances/gameGuard.ts listProcesses and windowsProcesses, instances/launcherClose.ts listProcesses, instances/launcherLoader.ts listLauncherProcesses. Only the first can be moved off the main thread (runProcessListsWith).
- Rule: expected practice: one process-listing helper with one runner hook
- Proposed change: One core module returning {pid, ppid, name, commandLine} with a name filter, run through the existing process worker.
- Shared home: app/src/main/core/instances/processes.ts: listProcesses(filter?): Promise&lt;ProcessRow[]&gt;

### A3-035: The key-sorted canonical JSON function is written three times

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/loot/lootEdits.ts`
- Claim: Three core modules hold identical canonicalJson functions.
- Evidence: core/index/packIndex.ts (exported), core/loot/lootEdits.ts and core/tags/tagLayers.ts each define canonicalJson with the same array, object and scalar branches.
- Rule: expected practice: a comparison key is defined once, so two features agree on equality.
- Proposed change: Keep one export and import it in the other two.
- Shared home: app/src/shared/json.ts: canonicalJson(value: JsonValue): string

### A3-036: NBT tag accessors are redefined in each module that reads NBT

**Status: fixed 2026-12-28; two form readers differ on purpose in float spelling and in throwing** · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/nbt/structure.ts`
- Claim: The same small helpers for reading a child, a list, a string or a number out of an NBT tag are written separately in at least eight files.
- Evidence: child: core/nbt/structure.ts, core/region/chunkSummary.ts, core/render/structureScene.ts, core/structures/jigsawAssembly.ts, core/world/worldScan.ts (field). items or listItems: nbt/structure.ts, region/chunkSummary.ts, render/structureScene.ts, mcp/worldTools.ts listOf. text or stringOf: region/chunkSummary.ts, render/structureScene.ts, spawners/trialSpawner.ts, structures/jigsawAssembly.ts, mcp/worldTools.ts textOf. numberOf: commands/componentForms.ts, spawners/trialSpawner.ts, generators/traderSchema.ts.
- Rule: expected practice: typed accessors live beside the tag types they read.
- Proposed change: Export child, listItems, stringOf, numberOf and intList from core/nbt and import them.
- Shared home: app/src/main/core/nbt/access.ts: child(tag, key), listItems(tag), stringOf(tag), numberOf(tag), intList(tag)

### A3-037: The recipe io export is read by two copies of the same code

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/recipes/gameRecipes.ts`
- Claim: readGameRecipeFile repeats the io branch of readGameRecipeExport.
- Evidence: Both functions in core/recipes/gameRecipes.ts read the file, JSON.parse it, safeParse it with gameRecipeFileSchema, map recipes by id and warn on failure, with different warning texts.
- Rule: expected practice: one reader per export file.
- Proposed change: Have readGameRecipeExport call readGameRecipeFile for files.io.
- Shared home: app/src/main/core/recipes/gameRecipes.ts: readGameRecipeFile(file) used by both

### A3-038: Transitional-item filtering is duplicated between the two recipe readers

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/recipes/shapeFlow.ts`
- Claim: readRecipeFlow and readFlowByShape end with the same code that strips the carried item from inputs and outputs and attaches tags and fluids.
- Evidence: Compared the last 15 lines of readRecipeFlow (recipeFlow.ts) and readFlowByShape (shapeFlow.ts); they differ only in how the lists are collected.
- Rule: expected practice: one place for a recipe rule, so the two readers cannot drift.
- Proposed change: Extract finishFlow(data, inputs, outputs, tags, fluids) in recipeFlow.ts.
- Shared home: app/src/main/core/recipes/recipeFlow.ts: finishFlow(...)

### A3-039: Git status letter table is written twice

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/release/gitHistory.ts`
- Claim: git.ts and gitHistory.ts each define the same letter-to-change-kind map and a lookup over it.
- Evidence: git.ts KIND with kind(), gitHistory.ts KINDS with changeKind(); the seven entries are identical and gitHistory already imports from git.ts.
- Rule: expected practice: one definition of a wire mapping.
- Proposed change: Export changeKind from git.ts and use it in both.
- Shared home: app/src/main/core/release/git.ts: changeKind(code)

### A3-040: Resource id splitting and record checks are copied across modules

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/render/iconRecipe.ts`
- Claim: The same resource-id split, default-namespace and isRecord helpers are redefined in many files.
- Evidence: splitResourceId is defined identically in render/iconRecipe.ts and loot/lootOdds.ts; further split or splitId variants in render/kubejsAssets.ts, services/fluidIndex.ts, services/packIntelReader.ts and generators/tradeBook.ts; withNamespace in shared/generators.ts, shared/skillModel.ts, structures/jigsawAssembly.ts, tags/tagLayers.ts and mcp/packTools.ts; a search for isRecord/isObject definitions under core/ returned more than 15 files.
- Rule: expected practice: identifier parsing has one definition
- Proposed change: Add app/src/shared/resourceId.ts (split, qualify) and one isRecord in shared, and import them.
- Shared home: app/src/shared/resourceId.ts: splitId(ref, fallback), qualify(ref), isRecord(value)

### A3-041: Two exported decodeText functions with different return types

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/search/textSearch.ts`
- Claim: The search module and the file service each export a decodeText that repeats the binary probe and strict UTF-8 decode.
- Evidence: core/search/textSearch.ts decodeText returns a string or null; services/files.ts decodeText returns { text, bom, eol } or null. Both probe the first 8000 bytes for NUL and decode with a fatal UTF-8 decoder.
- Rule: expected practice: one decode rule for what counts as a text file.
- Proposed change: Keep the richer function in core and have search use its text field.
- Shared home: app/src/main/core/text/decode.ts: decodeText(bytes): { text, bom, eol } | null

### A3-042: Recursive directory walkers are rewritten per feature

**Status: closed 2026-12-28: six plain walks share one helper; the search and storage walks differ on purpose in links and limits** · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/tags/tagLayers.ts`
- Claim: Core code holds many hand-written recursive walks that differ in ordering, symlink handling and error reporting.
- Evidence: Found: assetStack.ts filesUnder, structureCatalog.ts walkData, liveTags.ts walk, tagLayers.ts listJsonFiles, scriptsEditedAfter and scriptRecipeIds, folderWalk.ts, textSearch.ts walkWorkspace, storage/scan.ts, liveIconImport.ts pngFiles. One collectTagLayers run with game rows walks kubejs/server_scripts three times (newestTagEdit, scriptRecipeIds, scriptsEditedAfter).
- Rule: expected practice: one walker with options, so error logging and symlink rules are uniform
- Proposed change: Add core/fs/walk.ts and use it; list server scripts once per collection.
- Shared home: app/src/main/core/fs/walk.ts: walkFiles(root, { skip, filter, limit, followLinks }) returning files and truncated

### A3-043: The is-this-a-JSON-object guard is rewritten in file after file

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/worldgen/packLayers.ts`
- Claim: The same plain-object type guard is declared under three names across core, shared and renderer code.
- Evidence: A search of app/src for record/isRecord/isObject definitions found copies in 10 files (biomeSourceShapes, blockColours, densityShapes, featureOrder, floorLint, packLayers, placement, tuning, worldgenPack, wrapModifiers) and in auditInputs.ts, launcherLoader.ts, geckoRig.ts, modelView.ts, jigsawAssembly.ts, structureCatalog.ts, WorldgenEditor.tsx, guideAddons.ts, guidePresets.ts and guideTheme.ts.
- Rule: expected practice: one shared guard for a check every JSON reader needs
- Proposed change: Export one isJsonObject guard from app/src/shared and replace the copies as files are touched.
- Shared home: app/src/shared/json.ts exporting isJsonObject(value: unknown): value is Record&lt;string, unknown&gt;.

### A3-044: Id qualifying, air sets and Java int helpers are redefined per file

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/main/core/worldgen/placement.ts`
- Claim: The same small Minecraft helpers are declared again in several worldgen files although exported versions exist.
- Evidence: Air set: savedTerrain.ts (exported), placement.ts, surface.ts, mcp/worldTools.ts, plus an inline test in blockColours.ts. Namespace qualifying: state.ts qualify (exported), biomeSourceShapes.ts, densityShapes.ts, core/audit/auditInputs.ts, core/loot/lootItemSearch.ts. javaInt: identical lines in fastNoise.ts and libraryDensity.ts. Vertical anchor resolution: placement.ts anchorY and surface.ts #anchor. Cellular return types: RETURN_TYPES in libraryDensity.ts and the options list in densityShapes.ts.
- Rule: expected practice: one definition per game rule, so a new profile changes one place
- Proposed change: Put the air set, id qualifier and javaInt in one core module and import them; have surface.ts use anchorY and densityShapes.ts use the exported return type list.
- Shared home: A small module such as app/src/main/core/ids.ts exporting qualify(id), AIR_BLOCKS and javaInt(v).

### A3-045: Small helpers are redefined across the MCP files

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/mcp/modTools.ts`
- Claim: messageOf, readIf, the quest field-to-plain switch, the dotted-path walk and the local/talia folder join each exist in two or three copies.
- Evidence: modTools.ts redefines shared/errors messageOf; readIf is identical in keybindTools.ts, outputTools.ts and skillTools.ts; editPlain (questTools.ts) and fieldPlain (stagedTools.ts) are the same switch; the dotted-path regex walk is in scope.ts pathSteps, toolHelpers.ts descend and worldTools.ts matchesWhere; folderOf is in live.ts and gameAccess.ts and inline in sessionTools.ts; guide_check repeats the front-matter parse that frontOf in questTools.ts does.
- Rule: expected practice: one definition per helper.
- Proposed change: Import messageOf from shared/errors; move readIf, the field-to-plain switch and the local/talia folder into toolHelpers; make descend and matchesWhere walk pathSteps.
- Shared home: app/src/main/mcp/toolHelpers.ts

### A3-046: Companion install logic exists twice and the dev-run copy has fewer guards

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/devClients.ts`
- Claim: DevClients.install repeats Companion's jar choice, old-jar removal and copy, without the held-open message, the still-listed check or the newer-version rule.
- Evidence: companion.ts jarFor/installed/install/#deleteJars/#outdated against devClients.ts install: the latter calls rmSync and copyFileSync directly and replaces a newer installed companion with the bundled one, which companion.ts newerVersion avoids.
- Rule: expected practice: one implementation of putting the companion into a mods folder
- Proposed change: Move jar choice, outdated test, delete and copy into one function taking a mods folder and a jar list; both callers keep their own running-game guard.
- Shared home: app/src/main/services/companion.ts (exported installInto(mods, jar)) or core/instances

### A3-047: Path folding for comparison is reimplemented in many modules

**Status: fixed 2026-12-28; folder-name hashes and jar key folding differ on purpose** · Severity low · Effort medium · Risk low

- Where: `app/src/main/services/locations.ts`
- Claim: The rule 'resolve, and lower-case on Windows' is written again in at least eight places, some of which lower-case on every platform.
- Evidence: grep for toLowerCase path folds in app/src/main: locations.ts, modLibrary.ts pathKey, jarFiles.ts fold, legacyData.ts sameDir/pathFor, dataRoot.ts, dataMove.ts, storageBudget.ts, structureScenes.ts foldPath, core/instances/discoverInstances.ts, mcp/endpoints.ts fold; packJars.ts keyOf, recipeCaptures.ts captureFolder and projectJar.ts projectFolder lower-case unconditionally.
- Rule: expected practice: one path identity helper, so two modules never disagree whether two paths are the same file.
- Proposed change: Move normaliseRoot/samePath to app/src/main/core (core must not import services) and use it everywhere; keep the existing hash inputs where they name folders on disk.
- Shared home: app/src/main/core/paths.ts exporting normaliseRoot(path, platform) and samePath(a, b, platform)

### A3-048: Listing the jars in the mods folder is rewritten with differing filters

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk medium

- Where: `app/src/main/services/packJars.ts`
- Claim: At least six places read the mods folder for jars, and they differ on whether a directory counts, how names sort and what a missing folder returns.
- Evidence: services/modLibrary.ts jarsIn keeps files only, sorts case-insensitively and returns [] on error; services/packJars.ts and core/mods/modManifest.ts sort by code unit; services/modList.ts returns the string missing; core/issues/packMods.ts returns null; contentSync/installedMods.ts and core/index/packIndex.ts listModJars are two more.
- Rule: expected practice: one answer to which jars the pack has.
- Proposed change: One listModsFolder(modsDir) in core returning file names, with the caller choosing how to treat a missing folder.
- Shared home: app/src/main/core/mods/modsFolder.ts: listModsFolder(modsDir): { names: string[] } | null

### A3-049: Sleep helpers are redefined wherever a service or tool waits

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/main/services/scratchServer.ts`
- Claim: The same promise-around-setTimeout helper is declared or inlined in ten files.
- Evidence: grep for new Promise around setTimeout finds 13 sites in core/instances/instanceJsonLaunch.ts, mcp/live.ts, mcp/liveKubejs.ts, mcp/worldTools.ts, services/devClients.ts, services/packSetup.ts, services/scratchServer.ts, services/secondClient.ts, services/waitUntil.ts and renderer TerminalPanel.tsx.
- Rule: expected practice: a one-line utility lives in one place.
- Proposed change: Use node:timers/promises setTimeout in main and one sleep export in shared for the renderer.
- Shared home: app/src/shared/sleep.ts: sleep(ms: number): Promise&lt;void&gt;

### A3-050: The same process-alive check is defined three times

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/storageBudget.ts`
- Claim: alive(pid) is written separately in three services.
- Evidence: grep for "function alive(" in app/src/main finds devClients.ts, storageBudget.ts and windows.ts; the storageBudget.ts and windows.ts bodies are identical (process.kill(pid, 0), EPERM counts as alive).
- Rule: expected practice: one shared helper, so a platform fix lands once
- Proposed change: Move it to a core process helper.
- Shared home: app/src/main/core/process: isAlive(pid: number): boolean

### A3-051: Minecraft colour codes are tabled three times

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/editor/languages/colourCodes.ts`
- Claim: The sixteen formatting-code colours are written out separately in the editor highlighter, the shared quest text module and the quest editor.
- Evidence: colourCodes.ts MC_COLOURS (dark and light), app/src/shared/questText.ts CODE_COLORS (name and hex) and a [code, hex] list in views/quests/QuestEditor.tsx all carry the same values.
- Rule: expected practice: one table per game fact
- Proposed change: Keep the table in app/src/shared (code, name, hex, light override) and derive the other two from it.
- Shared home: app/src/shared/questText.ts (or a new shared/formatCodes.ts) exporting one CODE_COLORS record

### A3-052: Context menus are hand-built beside the shared ContextMenu component

**Status: fixed 2026-12-29 by decision: the quest sidebar's right-click menu is the shared context menu** · also lens 7 · Severity low · Effort medium · Risk low

- Where: `app/src/renderer/src/shell/ContextMenu.tsx`
- Claim: A shared ContextMenu clamps to the window and closes on Escape, but the activity bar, editor tabs and several views build their own unclamped menus.
- Evidence: grep for className="context-menu in app/src/renderer: ContextMenu.tsx plus hand-built copies in shell/ActivityBar.tsx, shell/EditorArea.tsx, views/Explorer.tsx, views/nbt/NbtTree.tsx, views/Problems.tsx, views/quests/QuestBoard.tsx (two) and views/quests/QuestSidebar.tsx. The ones read here (ActivityBar BarMenu, EditorArea tab menu) set left/top to the raw pointer position, so a click near the bottom or right edge opens off-screen.
- Rule: the house design system standard, '2. Shared components': a screen adds or extends a component; it does not style one-off markup
- Proposed change: Render every context menu through ContextMenu (MenuEntry[]), extending it where a view needs more.
- Shared home: app/src/renderer/src/shell/ContextMenu.tsx: &lt;ContextMenu at items onClose /&gt;

### A3-053: The sash drag logic is written twice and neither copy handles pointercancel

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/shell/Sash.tsx`
- Claim: The pane sash and the editor grid sash each attach their own pointermove and pointerup listeners.
- Evidence: shell/Sash.tsx and the grid sash in shell/EditorArea.tsx set pointer capture, add move and up listeners and remove them only in up; a cancelled pointer leaves the move listener attached.
- Rule: expected practice: one drag helper that also ends on pointercancel.
- Proposed change: A startDrag(target, pointerId, onMove) helper that removes its listeners on pointerup and pointercancel.
- Shared home: app/src/renderer/src/shell/drag.ts: startDrag(event, onMove): void

### A3-054: Four different segmented-control styles across modules

**Status: fixed 2026-12-29 by decision: one segmented control draws all 39 pick-one rows, in the grey fill and accent border look** · also lens 7 · Severity low · Effort medium · Risk low

- Where: `app/src/renderer/src/theme.css`
- Claim: Modules draw the same pick-one button row with four separate class families that look different.
- Evidence: theme.css defines .segmented, .loot-seg, .sk-seg and .builder-kinds, each with its own border, radius and selected colour (active class on --bg-active, aria-pressed on --selection, recessed track, accent border).
- Rule: the house design system standard, 2. Shared components
- Proposed change: One segmented-control component in a shared ui folder, used by all of them.
- Follow: .segmented

### A3-055: The game's tooltip and item slot styles are written several times

**Status: fixed 2026-12-29 by decision: one tooltip colour rule and one item slot bevel** · Severity low · Effort medium · Risk low

- Where: `app/src/renderer/src/theme.css`
- Claim: The in-game tooltip look is defined three times with drifting colours, and the inventory slot look twice.
- Evidence: .rg-tip (border #2a0b5e, fill alpha 0.96), .gma-tip-pop (#2a0a5e, 0.94) and .sk-tooltip (#2b0a5e, 0.94); .chest-slot draws its bevel with borders while .vt-slot/.gm-slot draw the same bevel with inset shadows. .source-badge.loader and .live repeat the colour pairs of .tier-badge.neoforge and .library.
- Rule: the house design system standard, 2. Shared components
- Proposed change: Shared game-tooltip and game-slot styles backed by --mc-* tokens.
- Shared home: app/src/renderer/src, a shared ui folder exporting McTooltip and McSlot components with one stylesheet section

### A3-056: Context menus are hand-built although a shared one exists

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/Explorer.tsx`
- Claim: Explorer and Problems build their own backdrop and menu markup instead of using shell/ContextMenu, which other views already use.
- Evidence: A search for className="context-backdrop" finds hand-built menus in Explorer.tsx, Problems.tsx, nbt/NbtTree.tsx, shell/EditorArea.tsx, quests/QuestSidebar.tsx, quests/QuestBoard.tsx, ActivityBar.tsx and Breadcrumbs.tsx besides shell/ContextMenu.tsx; BuildersSidebar uses the shared one. The hand-built ones place the menu at the raw pointer position.
- Rule: the house design system standard, 2. Shared components
- Proposed change: Use shell/ContextMenu for these menus.
- Shared home: app/src/renderer/src/shell/ContextMenu.tsx

### A3-057: Items and Fluids grids duplicate their selection and grid code

**Status: fixed 2026-12-28: Items and Fluids share one grid** · Severity low · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/FluidsView.tsx`
- Claim: FluidsView and the item grid repeat the multi-select, drag-ids, column measuring, virtualised row and toolbar code.
- Evidence: FluidsView.tsx lines 189-234 and FluidRow match ItemsView.tsx ItemGrid and GridRow nearly line for line (onSelect and dragIds differ only in the store used).
- Rule: expected practice: one grid component parameterised by store, icon and filters
- Proposed change: Extract an IdGrid component with a selection hook and use it for both kinds.
- Shared home: app/src/renderer/src/views (IdGrid component)

### A3-058: No shared ui/ component set; tab strips, filters and states are redone

**Status: fixed 2026-12-29 by decision: one sidebar filter box and one loading and empty line, 22 px high like a tree row** · also lens 7 · Severity low · Effort large · Risk medium

- Where: `app/src/renderer/src/views/PackItemsView.tsx`
- Claim: The renderer has no ui/ or components/ folder, so sidebar tab strips, filter boxes and loading, empty and error lines are written out in each module with differing classes.
- Evidence: renderer/src has editor, nbt, shell, terminal and views only. 16 role="tablist" strips in 16 files, 8 of them sidebar strips. Loading lines use view-empty muted (32), muted (26) and about ten other classes; empty lines use muted (35), view-empty muted (12) and ten other variants.
- Rule: the house design system standard section 2 "Shared components"
- Proposed change: Add renderer/src/ui with SidebarTabs, SidebarFilter, EmptyState and Loading, then move modules over one at a time.
- Shared home: app/src/renderer/src/ui: SidebarTabs({tabs, value, onChange, label}), SidebarFilter({viewKey, placeholder}), Loading({what}), EmptyState({text})

### A3-059: Icon-with-initials fallback is written many times

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/analysis/RecipeGui.tsx`
- Claim: The same 'item icon, or two initials when it fails' component is re-implemented across the loot, recipe, tag, reward and entity views.
- Evidence: The expression (id.split(':')[1] ?? id).slice(0, 2).toUpperCase() appears in LootRoll.tsx, LootView.tsx, RecipeGui.tsx (twice), TagView.tsx and quests/RewardForm.tsx; EntityPortrait.tsx and EntityViewer.tsx have variants. Only some reset the failed flag when the id changes (LootView Icon and TagView MemberCell do not).
- Rule: the house design system standard, 2. Shared components
- Proposed change: One shared icon component with fallback and reset-on-id-change.
- Shared home: a new app/src/renderer/src/ui folder: IdIcon({ src, id, size })

### A3-060: Relative time and plural helpers are duplicated

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/builders/BuildersSidebar.tsx`
- Claim: Three views carry their own 'n min ago' formatter and two their own plural helper.
- Evidence: ago() in builders/BuildersSidebar.tsx, generators/GeneratorsSidebar.tsx (identical) and analysis/RecipesView.tsx (number input, same thresholds); plural() in SearchView.tsx and SetupView.tsx.
- Rule: expected practice: one formatter per format
- Proposed change: Move ago(at) and plural(n, word) into one renderer helper module.
- Shared home: app/src/shared (format helpers)

### A3-061: Diff hunk rendering is copied into several views

**Status: fixed 2026-12-27; one copy outside the views keeps its own** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/generators/GeneratorView.tsx`
- Claim: The line-number, sign and text markup for a diff hunk is written separately in at least five views.
- Evidence: A search for `rt-dl ${` in app/src finds McpChanges.tsx, analysis/RecipeDrafts.tsx, generators/GeneratorView.tsx, quests/RewardTableView.tsx (two places) and worldgen/WorldgenEditor.tsx.
- Rule: the house design system standard, 2. Shared components
- Proposed change: One DiffHunks component taking the hunks from shared/lineDiff.
- Shared home: a new app/src/renderer/src/ui folder: DiffHunks({ hunks })

### A3-062: The builder Presets panel exists three times

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/generators/GeneratorView.tsx`
- Claim: Command, generator and spawner views each build the same search box, grouped preset folds and Drafts fold.
- Evidence: CommandView.tsx, SpawnerView.tsx and GeneratorView.tsx each define a function Presets with the same gen-presets markup: a "Search presets" input, one Fold per source with a triage-count, and a Drafts fold. SpawnersSidebar also declares the same source groups. The copies differ in loading text (CommandView has none) and in whether drafts show a saved time (CommandView does not). QuestThemeView has a separate select-based Presets, not counted.
- Rule: expected practice: one component for one panel; see the house design system standard on shared components.
- Proposed change: A shared PresetList component taking groups (label, empty text, rows), drafts and the open callbacks.
- Shared home: app/src/renderer/src/views/builders/PresetList.tsx: PresetList({ groups, drafts, query, onQuery })

### A3-063: The sidebar tab strip is hand-written in eight views

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/renderer/src/views/github/GithubSidebar.tsx`
- Claim: Seven views repeat the same tablist markup, locked-tab filtering and trace call, and an eighth hand-writes a segmented variant.
- Evidence: grep for role="tablist" with class structure-tabs finds BuildersSidebar, GuideSidebar, TradingSidebar, GithubSidebar, CrashView, PackItemsView, StructuresView and WorldsSidebar (the last uses class segmented and was seen only by grep). The first seven map a TABS array to buttons with role="tab", aria-selected, an active class and an onClick that logs. Guide, Builders and Trading, read in full, do not handle arrow keys.
- Rule: expected practice: one tab strip component, so keyboard behaviour and locking are decided once (the house design system standard).
- Proposed change: A SidebarTabs component taking tabs, the active id, the locked id, a label and onPick; add arrow-key movement there.
- Shared home: app/src/renderer/src/shell/SidebarTabs.tsx: SidebarTabs&lt;T&gt;({ tabs, active, locked, label, onPick })

### A3-064: Monaco font settings and fallback are copied into five editors

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/library/LibraryClassView.tsx`
- Claim: Each embedded Monaco editor repeats the font family fallback string and its own font size handling.
- Evidence: The fallback string appears in CodeEditor.tsx, LibraryClassView.tsx, PresetView.tsx, SnbtPane.tsx and release/CompareView.tsx.
- Rule: expected practice: one definition of the editor defaults.
- Proposed change: Add an editorFontOptions(settings) helper and use it in all five.
- Shared home: app/src/renderer/src/editor: editorFontOptions(settings) returning { fontSize, fontFamily, minimap }

### A3-065: useDebounced is written twice

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/library/LibrarySearchView.tsx`
- Claim: The library search and imagery views each define their own useDebounced hook.
- Evidence: Two definitions found by searching app/src for "function useDebounced": LibrarySearchView.tsx (fixed delay) and ImageryView.tsx (delay argument, keyed on JSON.stringify).
- Rule: expected practice: a shared hook lives in one place.
- Proposed change: Move one useDebounced(value, ms) to a renderer hooks module.
- Shared home: app/src/renderer/src (hooks module): useDebounced&lt;T&gt;(value: T, ms: number): T

### A3-066: The guide preview reads and draws crafting recipes with its own code

**Status: fixed 2026-12-29 by decision: the guide preview reads recipes through the shared reader and shows the next item of a slot every 2 seconds, as measured in both GuideMe jars. Where GuideMe draws no recipe for a type the preview shows a note in the owner's wording, with links to the GuideMe Recipes Compat mod and its tracker, and the companion exports the recipe types the running game can draw (4 guides and 109 types on the 1.21.1 test pack). The export was also seen in a 26.1.2 game on 2026-12-30, with GuideMe added to the test pack and a throwaway guide the check puts in and removes (1 guide, 4 types)** · Severity low · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/markdown/GuideParts.tsx`
- Claim: The GuideMe preview has its own ingredient and result reader and slot grid beside the recipe view and the core recipe readers.
- Evidence: GuideParts.tsx ingredientIds, resultOf, Slot and RecipeCard parse shaped and shapeless recipes in the renderer and show only the first alternative of an ingredient; core/recipes already reads the same files and views/analysis/RecipeGui.tsx draws them with tag cycling.
- Rule: expected practice: a recipe file is interpreted in one place.
- Proposed change: Return the grid and result from the core recipe reader with the guide recipe, and keep only the game-styled drawing in the preview.
- Shared home: app/src/main/core/recipes: a grid result carried on GuideRecipe

### A3-067: Item search over the pack is written out three times

**Status: fixed 2026-12-27** · also lens 4 · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/quests/RewardForm.tsx`
- Claim: The same scan of packItems by id and name, and the same id-to-name Map, are repeated in several components, each rebuilding them over tens of thousands of rows.
- Evidence: The filter is in ItemPicker and ItemMultiPicker (RewardForm.tsx) and in views/analysis/RecipesView.tsx; new Map(rows.map(...)) is built in ItemPicker, ItemMultiPicker, RewardBuilder and RewardTableView. Each filter lowercases every row for every term and only then takes the first 30 or 60; a test pack has 48,350 items (the recorded performance pass).
- Rule: expected practice: one shared derived lookup and search, built once per item list
- Proposed change: Add a derived store next to packItems with the name map and lowercased search strings, and one searchItems(query, limit) that stops at the limit.
- Shared home: app/src/renderer/src (beside packItems in workbench.ts): itemNames(): Map&lt;string, string|null&gt;; searchItems(query: string, limit: number): ItemRow[]

### A3-068: The shared file diff component lives inside the reward table view

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/quests/RewardTableView.tsx`
- Claim: Release, sync, override and quest board screens import their diff from a 1279-line quest reward table module.
- Evidence: FileDiff, with splitRows and SplitCell, is imported by views/overrides/OverrideViews.tsx, views/quests/QuestBoard.tsx, views/release/BumpView.tsx and views/sync/SyncViews.tsx. Its type is named QuestFileChange although BumpView feeds it version and changelog files.
- Rule: the house design system standard, 2. Shared components
- Proposed change: Move FileDiff and its helpers to a shared component file with a neutral FileChange type.
- Shared home: app/src/renderer/src/shell/FileDiff.tsx exporting FileDiff({ change, split })

### A3-069: Two separate pack texture loaders with different animation rules

**Status: fixed 2026-12-28; the theme preview's extra sprite paths and tints differ on purpose** · Severity low · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/quests/theme/themeTextures.ts`
- Claim: The quest theme preview and the rest of the quest and skill views locate, decode and split pack textures in two different ways.
- Evidence: themeTextures.ts loadSheet reads the .mcmeta file for frame layout and tries gui/sprites paths; questTextures.tsx loadTexture ignores .mcmeta and treats any image whose height is a multiple of its width as a frame strip. Both call index.locate, resourceUrl and new Image, with separate caches.
- Rule: expected practice: one texture loader, so the same texture is read the same way on every screen
- Proposed change: Let one loader return the image plus .mcmeta frame data and have both views use it.
- Shared home: a renderer texture module: loadPackTexture(ref) =&gt; { url, image, width, height, frames, smooth }

### A3-070: Copy-to-clipboard with a notice is duplicated, some without error handling

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/release/ReleaseSidebar.tsx`
- Claim: The same copy helper exists twice in the release views and three other buttons write an inline version that ignores a refused clipboard.
- Evidence: copyText in ReleaseSidebar.tsx and copy in gitUi.tsx are identical. LootView.tsx, BuilderShell.tsx and SpawnerView.tsx use writeText(...).then(notify 'Copied.') with no rejection handler; RewardBuilder.tsx reports success without waiting for the write.
- Rule: expected practice: one helper; the house error handling standard notes an unfocused Electron window refuses clipboard writes
- Proposed change: Add one copyToClipboard(text, what) helper next to notify and use it everywhere.
- Shared home: app/src/renderer/src/api.ts, beside notify: copyToClipboard(text: string, what: string): Promise&lt;void&gt;

### A3-071: Pan, zoom and box select are written separately for the two node boards

**Status: fixed 2026-12-29 by decision: both boards zoom on the same smooth curve with a 4 px drag start, each with its own limits; the quest board's values are pinned unchanged** · also lens 7 · Severity low · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/skills/SkillBoard.tsx`
- Claim: The quest board and the skill board each implement their own wheel zoom, pan drag and box selection.
- Evidence: quests/QuestBoard.tsx onWheel and skills/SkillBoard.tsx onWheel both zoom about the cursor, with different curves (Math.exp(-deltaY * 0.0015), limits 4 to 160, against a fixed 1.15 step, limits 0.2 to 6); both keep pan and box drag modes with their own movement thresholds (4 px Manhattan distance against 3 px straight-line distance).
- Rule: expected practice: two canvases of one kind share their navigation so they feel the same.
- Proposed change: A usePanZoom hook holding view state, wheel zoom, pan and box drag, used by both boards.
- Shared home: app/src/renderer/src/shell/usePanZoom.ts: usePanZoom({ min, max, onBox }) returns { view, setView, handlers }

### A3-072: Trading editors each redefine the same JSON and villager helpers

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/trading/EchoEditor.tsx`
- Claim: The JSON access helpers are copied between the trading editors, and the villager NBT builder between two of them.
- Evidence: Searched app/src/renderer/src: asObj is defined in EchoEditor, ProfessionEditor, TradeBook, TraderEditor and TradeScreen (5); asList in all of those but ProfessionEditor (4); without() in EchoEditor, ProfessionEditor and TraderEditor (3); villagerNbt() with identical logic in EchoEditor and TraderEditor (2).
- Rule: expected practice: a helper used by several views lives in one module.
- Proposed change: Move them to one trading/jsonValues module.
- Shared home: app/src/renderer/src/views/trading/jsonValues.ts exporting asObj, asList, without, villagerNbt(data) and underPath

### A3-073: Number inputs are written five times with two different commit rules

**Status: closed 2026-12-28: the two identical inputs are merged; the other three commit on blur with their own rounding on purpose** · also lens 7 · Severity low · Effort medium · Risk medium

- Where: `app/src/renderer/src/views/trading/TradeScreen.tsx`
- Claim: Five components wrap a numeric input with local text state, some committing on every keystroke and some on blur or Enter.
- Evidence: spawners/ConfigEditor.tsx Num and trading/TradeScreen.tsx Num are the same code apart from class name and step, and commit on each change; worldgen/BiomeSourceForm.tsx NumText and skills/skillParts.tsx NumField commit later (onCommit); worldgen/WorldgenEditor.tsx NumberControl is a fifth.
- Rule: expected practice: the same field type behaves the same way in every module.
- Proposed change: One NumberInput with a commit mode, used by all five.
- Shared home: app/src/renderer/src/shell/NumberInput.tsx: NumberInput({ value, onCommit, commit: "change" | "blur", int, min, step })

### A3-074: Custom trader offer 2 is marked wrong when offer 11 has the problem

**Status: fixed 2026-12-27** · also lens 9 · Severity low · Effort small · Risk low

- Where: `app/src/renderer/src/views/trading/TraderEditor.tsx`
- Claim: The offer error highlight matches note keys by string prefix without a separator, so an error in offers 10 to 19 also marks offer 2, and so on.
- Evidence: bad(1) tests startsWith('offers\u00001'), which also matches 'offers\u000010...'. TradeScreen, TradeBook, EchoEditor, ProfessionEditor and ConfigEditor all test k === prefix or startsWith(prefix + '\u0000'); the helper is written out in each.
- Rule: expected practice: path matching compares whole segments.
- Proposed change: Add one underPath(noteKeys, path) helper next to notesByPath and use it in all the trading editors.

### A3-075: Preset save places are declared three times

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/src/shared/builders.ts`
- Claim: The same ['pack', 'user'] list and its type are defined separately for builders, commands and spawners.
- Evidence: BUILDER_PRESET_PLACES in shared/builders.ts, PRESET_PLACES in shared/commands.ts, SPAWNER_PRESET_PLACES in shared/spawners.ts; ipc/handlers/builders.ts savePackPreset types all three callers as BuilderPresetPlace.
- Rule: expected practice: a single source for a shared enum
- Proposed change: Keep BUILDER_PRESET_PLACES and import it in commands.ts and spawners.ts.
- Shared home: app/src/shared/builders.ts, exporting BUILDER_PRESET_PLACES and BuilderPresetPlace

### A3-076: The same plain-object check is rewritten in several shared files

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: `app/src/shared/guidePresets.ts`
- Claim: Five shared modules each define their own "is a non-null, non-array object" guard.
- Evidence: isObject in shared/guideAddons.ts, shared/guideTheme.ts and shared/guidePresets.ts, and isRecord in shared/generators.ts and shared/nbt.ts, have the same body. More copies are likely outside shared (not counted).
- Rule: expected practice: one helper for one check
- Proposed change: Export one isRecord from a small shared module and import it.
- Shared home: app/src/shared/objects.ts exporting isRecord(value: unknown): value is Record&lt;string, unknown&gt;

### A3-077: The namespaced-id pattern is written out 17 times

**Status: fixed 2026-12-28** · Severity low · Effort medium · Risk low

- Where: `app/src/shared/packIntel.ts`
- Claim: The same anchored resource-location regex is declared separately across shared, main and renderer instead of being imported from one place.
- Evidence: A search of app/src for the pattern ^[a-z0-9_.-]+:[a-z0-9_./-]+$ finds it in shared (packIntel, recipeDrafts, loot, guidePresets, ipc/pack), main/core (conflictIgnores, professionSchema, tradeBook, fluidList, startupScripts, recipeShapes, variantGroups) and renderer (ItemsView, SchemaForm, RewardForm twice, quests/questTheme).
- Rule: expected practice: one definition for a shared format, so a change to it reaches every caller
- Proposed change: Export one RESOURCE_ID (and an isResourceId helper) from app/src/shared and import it everywhere.
- Shared home: app/src/shared/ids.ts exporting RESOURCE_ID: RegExp and isResourceId(value: string): boolean

### A3-078: Float-comparison and zip helpers are copied between corpus tests

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/corpus/worldgenPlacement.test.ts`
- Claim: bits(), ulps() and withZip() are each defined more than once in the corpus suite.
- Evidence: bits() in worldgenGolden, worldgenLibrary and worldgenPlacement; ulps() in the last two; withZip() in machineFacts and trialSpawners.
- Rule: expected practice: shared test helpers live in one module
- Proposed change: Move them into one corpus helper module.
- Shared home: app/test/corpus/helpers.ts: bits(v), ulps(a, b), withZip(path, use)

### A3-079: Worldgen and shop tests copy their converters and fixtures

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/corpus/worldgenSurface.test.ts`
- Claim: The preset rows to multi_noise converter, the worldgen folder-name object and the shop seed mapping are each repeated across test files.
- Evidence: worldgenSurface.test.ts presetSource and worldgenStages.test.ts preset convert rows the same way; worldgenJarPacks, worldgenPlacement, worldgenPreview, worldgenStages and worldgenTuning each assemble worldgenDir and dimension folder names by hand, as services/worldgenLibrary.ts does in an unexported block; shops.test.ts and packShop.test.ts each declare const SEEDS (with a differing fields list).
- Rule: the house testing standard: shared fixtures and helpers rather than copies.
- Proposed change: Export the folder-name builder from core/worldgen and move the converter and seed mapping into test helpers.
- Shared home: app/src/main/core/worldgen/worldgenPack.ts: packDirs(profile); app/test/helpers.ts

### A3-080: Temp folders are managed by hand beside useTempDir

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/guideCreate.test.ts`
- Claim: Many tests call mkdtempSync and track cleanup themselves, and some never remove what they create.
- Evidence: jarReader.test.ts makes two temp folders and removes neither folder; guideCreate, guideKnown, guidePresets and hardening keep their own arrays although helpers.useTempDir does this.
- Rule: expected practice: shared test helpers live in one module
- Proposed change: Use useTempDir() (with a prefix argument if wanted) in place of the hand-rolled lists.
- Shared home: app/test/helpers.ts: useTempDir(prefix?)

### A3-082: jarReader test hand-builds a zip that helpers.buildZip already builds

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/jarReader.test.ts`
- Claim: zipWith re-implements the local header, central directory, end record and CRC that buildZip provides.
- Evidence: jarReader.test.ts lines 7-41 versus buildZip in helpers.ts lines 36-74.
- Rule: expected practice: shared test helpers live in one module
- Proposed change: Call buildZip([{ name, data }]) and delete zipWith.
- Shared home: app/test/helpers.ts: buildZip(files)

### A3-083: Region file byte builders are written separately per suite

**Status: fixed 2026-12-27 for four suites; one keeps its own builder because it writes broken headers on purpose** · Severity low · Effort small · Risk low

- Where: `app/test/region.test.ts`
- Claim: Four suites and containers.test.ts each assemble region-file headers and sectors by hand.
- Evidence: Builders in mcpWorld.test.ts, mcpWrites.test.ts, region.test.ts, regionHealth.test.ts and containers.test.ts; their signatures differ.
- Rule: the house baseline, reuse shared code over repeating it.
- Proposed change: Share one builder that accepts chunk slots, compression and timestamps; keep the deliberately broken layouts of regionHealth as options.
- Shared home: app/test/helpers.ts

### A3-084: Each worldgen recorder repeats the game bootstrap, and they already differ

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: parity harness (dev only)
- Claim: Five Java recorders each carry their own empty-mod-list bootstrap.
- Evidence: Bounds, Codecs, Golden, Library and Shapes.java each look up LoadingModList.of by reflection and call Bootstrap.bootStrap; Shapes fills arguments by parameter type while the other four pass a fixed five, and Library omits the outer catch. a parity script and a performance check script likewise each hold the crash and log glob patterns.
- Rule: expected practice: one bootstrap, so a NeoForge signature change is fixed once.
- Proposed change: Move the bootstrap into one Java class compiled with each recorder.
- Shared home: a parity script: static void boot()

### A3-085: Archived fork of companion Java kept as text files

**Status: fixed 2026-12-27** · also lens 6 · Severity low · Effort small · Risk low

- Where: performance harness (dev only)
- Claim: a performance check script holds a full copy of the 26.1.2 LayoutExport with a one-off check wired in, plus LayoutCheck, which nothing references or builds.
- Evidence: git grep for LayoutCheck and f42-check/ outside that folder returns nothing; app/companion has no LayoutCheck; the .txt copy drifts from the live LayoutExport.java.
- Rule: expected practice: one-off harness code is deleted once the result is recorded; git keeps it
- Proposed change: Delete the folder and note the commit in the recipe captures decisions log if the check may be wanted again.

### A3-086: Write-a-file-under-a-root helper is redefined in 20 test files

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/kubejsAssets.test.ts`
- Claim: Twenty test files each define their own mkdir-then-writeFileSync helper.
- Evidence: Grep of app/test for write/put helper definitions; bodies differ only in JSON stringifying, return value and argument name.
- Rule: expected practice: shared fixtures live in app/test/helpers.ts, so a change to how fixtures are written is made once.
- Proposed change: Add one helper to app/test/helpers.ts and import it.
- Shared home: app/test/helpers.ts: putFile(root: string, rel: string, data: string | Uint8Array | object): string (objects are JSON-stringified, returns the full path)

### A3-087: Solid-colour raster and PNG fixture builders repeated in nine test files

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/kubejsAssets.test.ts`
- Claim: Nine test files each write their own loop that fills a blankRaster and optionally encodes it as PNG; two of them are identical.
- Evidence: Grep of app/test for solid/texture/painted definitions; mcpAsset.test.ts and modelView.test.ts have the same painted().
- Rule: expected practice: shared fixtures live in app/test/helpers.ts.
- Proposed change: Add solidRaster and paintedRaster to app/test/helpers.ts; callers encode with encodePng.
- Shared home: app/test/helpers.ts: solidRaster(width, height, rgba): Raster and paintedPng(width, height, (x, y) =&gt; rgba): Uint8Array

### A3-088: Loot table fixture and entry builders duplicated between two loot tests

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/lootRoll.test.ts`
- Claim: lootRoll.test.ts and lootWorkbench.test.ts repeat the item and sub builders and the same p:chest, p:sets/gems and v:junk tables.
- Evidence: Both pack() functions hold those three tables with identical entries, written once with count()/chance() shorthands and once inline.
- Rule: expected practice: a fixture used by two files is defined once, so both keep testing the same table.
- Proposed change: Move the builders and the shared tables to one fixture module; each file adds its own extra tables.
- Shared home: app/test/fixtures/lootPack.ts: item(), sub(), chestTables(): Record&lt;string, LootTableJson&gt;

### A3-089: Fake live-game ToolDeps rebuilt in four MCP test files

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/test/mcpAssistant.test.ts`
- Claim: Four MCP test files each build the same stubDeps-based fake of deps.live with absent, drive, a recording ask and played.
- Evidence: Each spreads base and base.live, overrides absent/drive/ask/played and records [op, fields] into an asked array.
- Rule: expected practice: a fake of one boundary has one home, so a change to ToolDeps['live'] is made once.
- Proposed change: Move one builder next to stubDeps (or into app/test/liveFakes.ts, which already holds the reply fakes).
- Shared home: app/test/liveFakes.ts: liveDeps(root, { drive, answer }): { deps: ToolDeps; asked: [op, fields, timeoutMs][]; played: string[] }

### A3-090: Recorded shots keep their own copy of the agent undo

**Status: fixed 2026-12-28** · Severity low

- Where: `app/src/main/mcp/live.ts`
- Claim: The function that records shots was a seventh copy of the undo used for agent changes.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Use `fileUndo` from services/agentChanges.ts.
