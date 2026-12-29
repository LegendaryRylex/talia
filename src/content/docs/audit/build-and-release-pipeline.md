---
title: "Lens 1: Build and release pipeline"
description: "Audit findings on build and release pipeline."
sidebar:
  label: "1. Build and release pipeline"
  order: 2
---

Build and release pipeline. This page lists 31 findings, 5 of them added during the fix session. Every finding from the audit itself was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## High severity

### A1-002: Uninstall can delete unrelated files in a chosen data folder

**Status: fixed 2026-12-26; the installer script compiles, the install and uninstall flows were not run** · Severity high · Effort small · Risk low

- Where: `app/installer/installer.nsh`
- Claim: The installer accepts a non-empty folder as the data folder, the app then stamps it with its marker file, and uninstalling with 'delete data' removes the whole folder recursively.
- Evidence: taliaDataPageLeave only rejects an empty string and folders inside $INSTDIR. app/src/main/index.ts calls markDataRoot(dataRoot.dir) on every start, which writes talia-data.txt into whatever folder that is. un.taliaFindData accepts any pointer folder holding the marker and customUnInstall runs RMDir /r $R9 on a yes. The in-app move (dataMove.ts checkMoveTarget) refuses a non-empty folder; the installer does not. The prompt says packs are not stored there and does not mention other files.
- Rule: expected practice: an uninstaller removes only what the app wrote; data loss otherwise (the house release must-haves R6 asks to remove the data root, not the user's other files)
- Proposed change: Refuse a non-empty folder without the marker on the installer page (or use a TALIA subfolder of it), and on uninstall delete only the known subfolders and files of the data root.

### A1-003: App code names a mod id outside the spec's allowed list

**Status: fixed 2026-12-26** · also lens 9 · Severity high · Effort medium · Risk medium

- Where: `app/src/main/core/tags/tagResolver.ts`
- Claim: The app hard-codes a third-party materials mod id that the spec's allowed list does not cover, so the release check would reject it.
- Evidence: The condition evaluator, the tag collector, the pack analysis service and two tests name the id. The release check was not run.
- Proposed change: Move that mod's condition and config reading behind the extension hook or a user-configured rule, and use neutral ids in the tests.

### A1-004: A test in the published tree names private packs

**Status: fixed 2026-12-26** · also lens 9 · Severity high · Effort small · Risk low

- Where: `app/test/mcpTools.test.ts`
- Claim: A test in the published tree names private packs, which the release gate only partly catches.
- Evidence: Four lines of one MCP tools test; one matches a forbidden gate pattern, the other three match none.
- Rule: the project conventions, 'Open source: only app/ is published': nothing in app/ names a private pack.
- Proposed change: Use invented pack names that keep the near-match shape.

### A1-005: Test fixtures trip the release gate's forbidden namespace pattern

**Status: fixed 2026-12-26; two lines in app/src that hold the quests mod's own key and file name still need an allowed entry in the gate** · also lens 9 · Severity high · Effort small · Risk low

- Where: `app/test/questAddons.test.ts`
- Claim: Some test fixtures use namespaces that the release gate's forbidden patterns reject.
- Evidence: 21 lines in four test files, found by applying the gate's own patterns.
- Rule: the project conventions, release gate section.
- Proposed change: Use invented namespaces, or build required mod ids the way the application source does; do not loosen the gate.

## Medium severity

### A1-006: Installer bundles git-ignored third-party tables that happen to be on disk

**Status: fixed 2026-12-26; the installed app fetches the trade presets on first use** · Severity medium · Effort small · Risk low

- Where: `app/electron-builder.yml`
- Claim: Fetched preset tables under presets/villagerconfig are git-ignored but packaged, so the installer's content depends on local state and is never seen by the release check.
- Evidence: app/.gitignore lists presets/villagerconfig/*/; the filter packages presets/**/*.json; release/win-unpacked/resources/presets holds 34 json files and the 1.21.1 and 26.1 folders exist locally. The app already downloads missing tables at a pinned commit (presetBundles.ts).
- Rule: expected practice: builds are reproducible from tracked files, and third-party data is shipped with its licence (the house release must-haves R3 lists data sources)
- Proposed change: Package only manifest.json and the built-in presets and let the runtime download the tables, or fetch and verify them as a build step and list their licence.

### A1-007: Installer unpacks native modules for every platform plus their C sources

**Status: fixed 2026-12-26; unpacked native modules went from 37 MB to 6.3 MB in a scratch build** · also lens 4 · Severity medium · Effort small · Risk low

- Where: `app/electron-builder.yml`
- Claim: asarUnpack and the default file set ship better-sqlite3 prebuilds for eight platforms, its SQLite C sources and node-pty's other-platform builds, none of which the Windows x64 build uses.
- Evidence: Measured in release/win-unpacked/resources/app.asar.unpacked/node_modules: better-sqlite3/prebuilds 17 MB (darwin, linux, linuxmusl, win32-arm64 and win32-x64), better-sqlite3/deps 9.9 MB, node-pty/prebuilds 5.2 MB of which win32-arm64 is 2.5 MB, node-pty/third_party 2.5 MB. Unpacked total 37 MB.
- Rule: expected practice: a desktop package carries only the target platform's binaries; it matters for download and disk on a low-end machine
- Proposed change: Exclude deps, src, third_party and non win32-x64 prebuilds in the files list, then check the packaged app loads both modules.

### A1-008: Installer build neither builds nor checks the companion jars

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: `app/installer/dist.mjs`
- Claim: npm run dist packages whatever jars sit in resources/companion, including none or jars stamped with an earlier version.
- Evidence: dist.mjs runs only electron-vite and electron-builder; electron-builder.yml copies resources/companion/*.jar; jarFor() picks the first jar named for the Minecraft version whatever its mod version; the release check has no companion check.
- Rule: the house release standard: nothing ships while the release check is blocked (the check should cover what is packaged)
- Proposed change: Have dist.mjs fail unless a jar for every companion profile with the package.json version exists.

### A1-009: No CI, so tests run only when someone runs them

**Status: fixed 2026-12-28: pre-push runs npm run check** · Severity medium · Effort medium · Risk low

- Where: `app/package.json`
- Claim: There is no workflow at the repo root or in app/, and the local hooks do not run typecheck or tests.
- Evidence: No .github folder at either level; pre-commit, commit-msg and pre-push read whole and none invokes npm.
- Rule: expected practice: an automatic check on push, since the app is to be published as an open repository
- Proposed change: Add a workflow that runs typecheck, tests and build, or have pre-push run the check script.

### A1-010: No linter and no single check script

**Status: fixed 2026-12-28** · Severity medium · Effort medium · Risk low

- Where: `app/package.json`
- Claim: The package has no linter, formatter or dead-code tool and no check command that runs typecheck, lint, tests and build together.
- Evidence: package.json scripts and devDependencies read whole: no eslint, knip or prettier and no check script.
- Rule: the house testing standard, The layers and The check script
- Proposed change: Add ESLint with the hooks rules, and a check script that prints PASS or FAIL per stage.

### A1-013: Crash triage parity script cannot import its reference

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: parity harness (dev only)
- Claim: The crash triage parity check points at a reference folder that no longer exists, so its import fails and crash parity can no longer be verified.
- Evidence: The script builds the path to an external reference tool and imports it; that folder is gone and the tool now lives elsewhere.
- Rule: the project conventions, Porting from the Python tools: parity checks against the originals are the acceptance test
- Proposed change: Point the script at the reference's current folder, taken from one configurable setting shared by the parity scripts.

### A1-014: Mod library parity script has no reference to run against

**Status: fixed 2026-12-28: compares against the dump only; mod discovery is no longer compared** · Severity medium · Effort small · Risk low

- Where: parity harness (dev only)
- Claim: The mod library parity check needs a reference script that does not exist at the expected place, so that parity cannot be re-run.
- Evidence: A search of the default input folder found no copy of the reference script the check reads.
- Rule: the project conventions, Reference material: F13 must reproduce the reference index and inventory
- Proposed change: Restore or relocate the reference, or retire the script and compare against saved reference outputs.

### A1-015: Most acceptance check scripts exit 0 after a FAIL

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk low

- Where: performance harness (dev only)
- Claim: 30 of the 48 a performance check script scripts print FAIL lines but never set an exit code.
- Evidence: Counted with grep -L for 'process.exit', 'process.exitCode' and 'finish(' over a performance check script; thrown errors are caught and printed in the scripts read, so a failed run reports success to its caller.
- Rule: expected practice: a test script exits non-zero on failure
- Proposed change: Give all checks the reporter and finish helper in a performance check script that already exits 1 on a FAIL.

### A1-016: Only two of the parity scripts run automatically

**Status: fixed 2026-12-26** · Severity medium · Effort medium · Risk low

- Where: performance harness (dev only)
- Claim: The acceptance runner runs pack_index.py and icon_recipes.py only; the other parity scripts and the worldgen recorders have no automatic runner, so they rot unnoticed.
- Evidence: git grep for verify.mjs and the other parity script names in tools, shipgate, a performance check script and docs/perf found no other caller; package.json, the publish script and the git hooks call nothing under a parity script Two of the unrun scripts are already broken (separate findings).
- Rule: the house testing standard (parity harnesses are tests) / expected practice: every harness has a runner
- Proposed change: List every parity script in one runner that verify.mjs calls, and delete the ones that are retired.

### A1-017: The acceptance runner exits 0 when checks fail

**Status: fixed 2026-12-26; a first run exits 1 on existing parity differences** · Severity medium · Effort small · Risk low

- Where: performance harness (dev only)
- Claim: a performance check script prints SOME FAILED but never sets a failing exit code, so nothing can gate on it.
- Evidence: Read whole: the script ends after writing the log and that line; there is no process.exit or process.exitCode anywhere in it.
- Rule: expected practice: a check runner exits non-zero on failure
- Proposed change: Set process.exitCode = 1 when any result is not ok.

### A1-018: Committed release defaults can never pass the public check

**Status: open** · Severity medium · Effort small · Risk low

- Where: release gate (dev only)
- Claim: The public release check requires a release channel that the committed defaults file does not have, so it cannot pass without a hand edit, and hand-made builds carry the dev channel.
- Evidence: The required channel is 'public', the committed channel is 'dev', and only the push script rewrites it temporarily.
- Rule: expected practice: the documented publish route can pass without editing tracked files
- Proposed change: Inject the channel at build time and check the built output.

### A1-020: Release check scans sources, never the built package

**Status: open** · Severity medium · Effort small · Risk low

- Where: release gate (dev only)
- Claim: The release check reads only tracked and unignored source files, so ignored inputs that the installer ships are never scanned.
- Evidence: The check lists files with git's standard ignore rules applied, while the package takes build output, companion jars and preset folders.
- Rule: the house release standard, Beta protocol: no private paths, machine names or drive letters in the shipped files
- Proposed change: Also scan the built package with the same patterns.

### A1-021: Beta and public targets cannot be built or gate-checked by the push script

**Status: fixed 2026-12-26** · Severity medium · Effort small · Risk low

- Where: release tooling (dev only)
- Claim: The beta and public targets cannot be built or checked with the push script because they have no publish destination.
- Evidence: The script stops before the release check when a non-dev target has no destination.
- Rule: expected practice: each release ring has one working command (the house release standard, The release check)
- Proposed change: Require a destination only when actually publishing.

### A1-022: Publishing a build runs no typecheck or tests

**Status: fixed 2026-12-26; the check fails on this machine until the drifted fixture tests are fixed** · Severity medium · Effort small · Risk low

- Where: release tooling (dev only)
- Claim: Publishing an internal build runs no typecheck or tests.
- Evidence: The internal publish step goes from the release check straight to building and publishing.
- Rule: the house release standard, Internal protocol: check passes (typecheck, lint, tests, build) before a build is distributed
- Proposed change: Run typecheck and tests before building for any publishing target.

### A1-023: Hand builds inherit an extension variable that the push script strips

**Status: fixed 2026-12-26; a hand build needs -Extensions or --extensions to include the extension folder** · Severity medium · Effort small · Risk low

- Where: release tooling (dev only)
- Claim: Hand-run builds take the extension variable from the shell, so a test setting can bake extensions into a normal installer.
- Evidence: The build script passes the whole environment on and the bundler includes extensions whenever the variable is set; only the publish script strips it.
- Rule: expected practice: the extension is included only when a target asks for it (FEATURE_SPEC D12)
- Proposed change: Have the build script drop the variable unless a flag asks for it.

## Low severity

### A1-024: Pre-commit content scan skips files whose names contain spaces

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: local git hooks
- Claim: The pre-commit content scan skips files whose names contain spaces.
- Evidence: The hook splits the staged list on whitespace and treats a failed read as clean.
- Rule: expected practice: a guard fails closed
- Proposed change: Read names NUL-separated and fail when a file cannot be read.

### A1-025: Developer mode ships off while the project conventions say keep it on

**Status: fixed 2026-12-28: the file follows the rule** · Severity low · Effort small · Risk low

- Where: project conventions
- Claim: The project conventions say developer mode is on by default until a release is prepared, and the code ships it off.
- Evidence: Project conventions, logging section, against developerMode in app/src/shared/releaseDefaults.json, which app/src/shared/settings.ts uses as the default of developer.enabled.
- Rule: the house release standard, After release: leave developer mode back on; Talia project notes, Logging
- Proposed change: Confirm the intended default, then update the project conventions or set the default back to true.

### A1-026: Git hooks have no install script and are lost on a fresh clone

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: project conventions
- Claim: The git hooks that enforce repository rules exist only in one clone, with no install script.
- Evidence: No script or tracked copy installs them.
- Rule: the house release standard, Git: local hooks enforce the rules (a clone without them enforces nothing)
- Proposed change: Track the hooks and set core.hooksPath from an install script.

### A1-027: Project conventions still say the repository has no remote

**Status: fixed 2026-12-28** · Severity low · Effort small · Risk low

- Where: project conventions
- Claim: The project conventions say the repository has no remote, but one is configured; the push rules themselves still stand.
- Evidence: The git configuration lists a remote named origin, while the git section of the project conventions says there is none yet.
- Rule: expected practice: project notes match the repository
- Proposed change: Update the line to say a remote exists and keep the push rules.

### A1-028: README lists documents that app/docs does not have

**Status: fixed 2026-12-27** · Severity low · Effort small · Risk low

- Where: `app/README.md`
- Claim: The layout section says app/docs holds a version profile changelog and an MCP tool reference, but it holds only two files about external control and live testing.
- Evidence: Glob of app/docs: external-control.md and live-testing.md.
- Rule: expected practice: the published README matches the tree
- Proposed change: Add the two documents or reword the line.

### A1-032: Unused imports and module constants pile up with no check for them

**Status: fixed 2026-12-28** · also lens 6 · Severity low · Effort small · Risk low

- Where: `app/src/main/services/skills.ts`
- Claim: Ten import names and two module declarations in app/src are never used.
- Evidence: A script, each hit confirmed by word search: createHash (main/index.ts), Emit (ipc/handlers/types.ts), isKeyName (mcp/keybindTools.ts), currentSession (mcp/sessionTools.ts), resourceUrl (GuideParts.tsx), openDocument (MarkdownPreview.tsx), QuestLink (QuestBoard.tsx), invoke (views/trading/packChanges.ts), lootTableRowSchema (shared/ipc/pack.ts), uriRef (shared/ipc/quests.ts), identity (core/render/geckoRig.ts), and CHOICE_FILE (services/skills.ts, which writes the literal 'skills.json' instead). The two in App.tsx are filed separately. tsconfig.base.json sets neither noUnusedLocals nor noUnusedParameters.
- Rule: the house testing standard "The layers": typecheck and lint cover unused code on every change
- Proposed change: Delete them, use CHOICE_FILE where the literal is written, and turn on noUnusedLocals.

### A1-033: The beta ship target repeats the nine top-level forbidden patterns

**Status: open** · also lens 3 · Severity low · Effort small · Risk low

- Where: release gate (dev only)
- Claim: The gate config holds the same forbidden list twice, so an edit can miss one.
- Evidence: In the release check's config, targets.beta.forbidden compares equal to the top-level forbidden list (9 entries each).
- Rule: expected practice: a release rule is stated once.
- Proposed change: Let a target name the top-level list instead of repeating it.

### A1-036: The verify script fails on a first run

**Status: fixed 2026-12-29 by decision: crash triage has a Mixin suspects list, and the crash check matches the reference on 259 of 259 files** · Severity low

- Where: `perf/verify.mjs`
- Claim: The verify script fails on a first run because five parity scripts report differences.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Run them and file each real difference.

### A1-037: The fluids check fails two of its checks

**Status: fixed 2026-12-28: the expectation was updated and it passes 32 of 32** · Severity low

- Where: `perf/fluids-check.mjs`
- Claim: The fluids check failed 2 of 32 checks because its expectation was out of date.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Run it and fix the check or the export.

### A1-038: The sqlite performance suite queries a column that no longer exists

**Status: fixed 2026-12-28** · Severity low

- Where: `perf/suites/sqlite.ts`, `app/src/main/core/render/iconStore.ts`
- Claim: The sqlite performance suite queried an icon image column that had been removed.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Join the image table in the query.

### A1-039: The performance harness gives unusable startup and heap results

**Status: fixed 2026-12-29; the startup timing is fixed and measured (755 ms empty, 1,234 ms restored). The heap session timed out when a stall left its item search saved, so the reopened grid never had the rows the next step waits for; the harness now waits for the cleared search to save, and a rerun finished 31 loops with the renderer heap at 58.5 to 60.0 MB. The run before the fix also passed, so the rerun alone does not prove it. A new baseline from a full run was taken later that day (`perf/baseline-2026-12-29.json`, 85 minutes, no failed run) and the 2026-10-09 file is kept. 43 old names had no match: 20 now match through an alias table, 16 belong to views that were merged or removed, 6 are calls no longer made on a fresh open and one never recorded anything** · Severity low

- Where: `perf/run.mjs`, `perf/suites/startup.mjs`
- Claim: The 10 minute heap session timed out, the app loaded time was negative and 39 baseline metrics matched no view.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Run the harness and rebaseline.

### A1-040: A parity check calls a changed dump folder current

**Status: fixed 2026-12-28** · Severity low

- Where: `parity/mod_library.py`
- Claim: A parity script treated a dump folder as current when the file names matched but the contents differed.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Compare size or hash as well.

### A1-041: A silent install can merge old data into a folder of the user's own files

**Status: fixed 2026-12-29; checked by reading the script for five cases, no installer was run, which the clean-machine run before the first release covers. Left: after the refused carry-over the installer can still write its choices file into that folder, so TALIA then uses it as its data folder** · Severity medium

- Where: `app/installer/installer.nsh`
- Claim: When an older install elsewhere had data to carry over, a silent install copied it into a default data folder that was not empty and had no marker, then deleted the source.
- Evidence: Read on 2026-12-29: only the interactive data page checked that the target was empty; the carry-over checked the target's marker and the source's other files, and its copy fallback ran when the rename failed on a non-empty target. Found during the fix session, not by the audit.
- Proposed change: Refuse the carry-over when the target has no marker and is not empty, and leave both folders as they are.

### A1-042: A stray Windows file makes a data folder count as mixed

**Status: fixed 2026-12-30 by decision: desktop.ini and Thumbs.db never count, and the proxy script from the app's former name counts as TALIA's own, in the installer's list and the data move's list alike. A unit test covers the move; the installer was not built or run** · Severity low

- Where: `app/installer/installer.nsh`, `app/src/main/services/dataMove.ts`
- Claim: A data folder holding a desktop.ini, or the proxy script left by the app under its former name, counts as holding the user's own files, so the installer does not carry the data over and an in-app move keeps the old folder.
- Evidence: Read on 2026-12-29: neither name is in the lists of known names in the installer or the data move. Found during the fix session, not by the audit.
- Proposed change: Decide which stray files are ignored, then add them to both lists.
