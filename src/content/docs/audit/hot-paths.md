---
title: "Lens 5: Hot paths"
description: "Audit findings on hot paths that could run 10x faster."
sidebar:
  label: "5. Hot paths"
  order: 6
---

Hot paths that could run 10x faster. This page lists 16 findings, 2 of them added during the fix session. Every finding from the audit itself was re-checked by a second reviewer who saw only the claim and where it is; a finding marked "not proven" fits the code but needs a measurement nobody has taken yet. What the fields mean is on the [audit overview](/talia/audit/).

## Medium severity

### A5-001: Class lookups reopen every jar each call to list its entries

**Status: fixed 2026-12-26; a repeat listing pass over 533 jars takes 24 ms against 300 ms** · Severity medium · Effort small · Risk low

- Where: `app/src/main/mcp/modTools.ts`
- Claim: jars_class without mod or jar lists the entries of every mod jar through a 12-archive cache, and a missed qualified name runs the whole pass again.
- Evidence: modTools.ts scanClasses calls deps.jarEntries per target; services/jarFiles.ts JarReader keeps 12 archives, so the rest are reopened and their central directories re-read. jars_class calls findClass a second time for the simple name. the large test pack the performance harness measures has 533 jars in mods/, so one miss is over 1,000 archive opens. Only the plain nested list is cached (plainNestedCache). Possible speed-up, not timed.
- Rule: expected practice: per-jar facts are computed once, keyed by size and mtime, instead of on every call.
- Proposed change: Cache each jar's class-entry names keyed by path, size and mtime in the MCP mod tools or JarReader.
- Speed-up argued from complexity, not measured.

### A5-002: Each folder listing reopens every jar though one scan could serve many

**Status: fixed 2026-12-26; not timed** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/generators.ts`
- Claim: The pack-file catalog runs one full jar scan per folder query, although collectPackFiles takes a list of queries and fills them all in one pass.
- Evidence: core/generators/fileCatalog.ts collectPackFiles(plan, extraRoots, queries) walks every base and mod jar once and matches each entry against every query. services/generators.ts #files always passes queries: [q]; the villager-trades planner starts three scans at once (trade_set, villager_trade, tags/villager_trade) and the dimension picker two. With the 533 mods of the large test pack in the recorded performance pass that is about 1,600 jar opens instead of 533.
- Rule: expected practice: one pass over the jars per batch of questions
- Proposed change: Batch the queries that are asked together into one job, or cache the entry-name list per index build and filter it for each query.
- Speed-up argued from complexity, not measured.

### A5-003: Id pickers rebuild the whole candidate list on every keystroke

**Status: fixed 2026-12-26; a narrow query over 100,000 synthetic recipes went from 21 to 2 ms** · Severity medium · Effort medium · Risk low

- Where: `app/src/main/services/generators.ts`
- Claim: generators.pick queries and maps the full recipe, item, lang or block set on the main thread for each typed query, then filters and sorts it to return 60 rows.
- Evidence: generators.ts pick(): 'recipe' runs a joined, ordered SQLite query for up to 100,000 rows; 'block' builds a Map over all items; 'entity_type' reads up to 50,000 lang rows by prefix; matches() joins and lower-cases every row. IdPicker.tsx calls it 120 ms after each keystroke. #facts() likewise builds a new Set of all item ids on every preview emit. the large test pack has 48,350 items (the recorded performance pass header). Not timed.
- Rule: expected practice: build candidate lists once per index build and filter the cached list, since typing is a hot path on the UI process
- Proposed change: Cache the [id, label, lower-cased haystack] rows per kind keyed on analysisPlan().builtAt, or push the term filter into SQL with a LIMIT; reuse one item-id Set per index.
- Speed-up argued from complexity, not measured.

### A5-004: recipeDetails opens every source jar on every call

**Status: fixed 2026-12-26; not measured** · Severity medium · Effort small · Risk low

- Where: `app/src/main/services/packAnalysis.ts`
- Claim: Asking who defines one recipe lists every jar in the pack again, with no cache of the listings.
- Evidence: recipeDetails() loops all collection.sources and awaits JarReader.list() for each non-pack source. JarReader keeps 12 archives open (jarFiles.ts, limit = 12), so on a pack of 533 mods nearly every call reopens and re-reads over 500 central directories, and evicts the archives other readers were using. Callers: checkRecipe (MCP recipe check), MCP recipe details and guideme.ts. Overrides keeps a namespace map for the same question (#mapNamespaces).
- Rule: expected practice: a per-build index of recipe id to defining sources, built once per index.
- Proposed change: Build the id-to-sources map in the tags.collect worker (it already reads every recipe entry) or cache entry-name sets per built key.
- Speed-up argued from complexity, not measured.

### A5-017: The loot editor works out odds on the main thread

**Status: fixed 2026-12-28: the odds run in a worker of their own, restarted and replayed after a crash** · Severity medium

- Where: `app/src/main/services/packAnalysis.ts`
- Claim: The loot editor runs the odds maths on the main thread.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Run the odds in a worker task.

## Low severity

### A5-005: Screenshot PNG writing and cropping run inside the frame callback

**Status: fixed 2026-12-27; not measured, not run in a game** · Severity low · Effort small · Risk medium

- Where: `app/companion/neoforge-26.1.2/src/main/java/app/talia/companion/LiveShots.java`
- Claim: Every live screenshot encodes the PNG, and for a crop or max width re-reads and rewrites it, in the callback before the next frame can start.
- Evidence: The takeScreenshot consumer calls image.writeToFile and then ImageCrop.apply on the file; a request can ask for up to 200 frames. Which thread the consumer runs on was taken from the Screenshot API use, not measured. At 2560 x 1440 each PNG encode handles 3.7 million pixels. Possible speed-up, not measured.
- Rule: expected practice: image encoding and file IO run off the render thread
- Proposed change: Hand the NativeImage to an IO executor for writing and cropping, close it there, and complete the future from that task.
- Possible speed-up, not measured.

### A5-006: Version-bump search runs before knowing it is needed, with a git spawn per commit until a match

**Status: fixed 2026-12-27; up to 100 git calls became one, not timed** · Severity low · Effort small · Risk low

- Where: `app/src/main/core/release/changelogAnchor.ts`
- Claim: The anchor search spawns git per historical version-file commit, up to the first match, even when a picked commit or the merge-base decides the anchor.
- Evidence: VERSION_HISTORY is 50 and valueAt runs 'git show' per sha, sequentially; with no match that is 50 process starts before the merge-base path. The result is otherwise used only to exclude the bump from a warning.
- Rule: expected practice: no eager subprocess work on a path that usually wins without it.
- Proposed change: Run it only when needed, or read all revisions through one git cat-file --batch.
- Speed-up argued from complexity, not measured.

### A5-007: JSON patching reparses the whole file once per changed value

**Status: fixed 2026-12-28: byte-identical on 32 real files, an 84-value patch went from 13 ms to 1 ms** · Severity low · Effort small · Risk medium

- Where: `app/src/main/core/skills/jsonPatch.ts`
- Claim: patchJsonText costs file size times changed values, because every set or remove parses the full text again and rescans it for style.
- Evidence: patch() calls setJson5Value or removeJson5Value per key; each calls parseJson5Tree on the whole string, and setJson5Value also runs styleOf (a regex over all lines and a full tree visit). Moving N skills costs about 2N parses of skills.json. Possible speed-up, not measured.
- Rule: expected practice: parse once, collect splices, apply them in one pass
- Proposed change: Gather edits as offset splices from one tree and apply them from the end.
- Possible speed-up, not measured.

### A5-008: Positional random draws use BigInt on per-block paths

**Status: closed 2026-12-28: 200,000 values take 88 ms, not worth risking seeded output** · Severity low · Effort medium · Risk medium

- Where: `app/src/main/core/worldgen/random.ts`
- Claim: Possible speed-up, not measured: every positional random is a new object doing 64-bit BigInt arithmetic, on paths that run per block.
- Evidence: oreVeins.ts VeinFill.at() and surface.ts vertical_gradient call factory.at(x, y, z).nextFloat() per block; positionSeed() and XoroshiroRandom.nextLong() are all BigInt operations, each of which allocates.
- Rule: expected practice: 64-bit arithmetic on a per-block path should use 32-bit number pairs
- Proposed change: Add a number-pair fast path for positional at() plus nextFloat and nextDouble, verified against the existing golden tests, after measuring its share of a terrain render.
- Possible speed-up, not measured.

### A5-009: Biome zoom and cellular noise build string cache keys in hot loops

**Status: fixed 2026-12-27; the biome zoom test went from about 320 to 110 ms** · Severity low · Effort small · Risk medium

- Where: `app/src/main/core/worldgen/surface.ts`
- Claim: Possible speed-up, not measured: per-block biome lookup and lithostitched cellular noise allocate a template string for every cache probe.
- Evidence: FuzzyBiomes.at() calls #fiddle 8 times, each building `${cx},${cy},${cz}` before the Map lookup, then #quart builds another; surface rules and the terrain view call biomeAt per column or block. libraryDensity.ts cellAt builds the same kind of key up to 27 times per sample. Sibling code (ColumnMemo, aquifer gridKey) already uses numeric keys.
- Rule: expected practice: a per-block path should not allocate for each cache probe
- Proposed change: Key these caches by a packed number as aquifer.ts gridKey does, and time the terrain view before and after.
- Possible speed-up, not measured.

### A5-010: A log tail parses every record of latest.log to keep the last few

**Status: fixed 2026-12-27; 37.1 to 24.4 ms on 200,000 log lines** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/gameLog.ts`
- Claim: Possible speed-up, not measured: gameLogTail splits and parses the whole file into records and then slices the last max.
- Evidence: gameLog.ts gameLogTail calls gameLogRecords on the full text; mcp/live.ts reads latest.log whole with readFileSync, calls it up to twice per live_log and once more for a line count in live_reload.
- Rule: expected practice: tail a large file from the end and count lines without building objects
- Proposed change: Count newlines for the line total and parse only from the since line, or scan backwards until max records match.
- Possible speed-up, not measured.

### A5-011: With the gh CLI account, every GitHub request starts a gh process

**Status: fixed 2026-12-27; not measured** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/githubAccount.ts`
- Claim: Possible speed-up, not measured: the token is fetched by running gh auth token each time the client makes a request.
- Evidence: githubAccount.ts passes token: () =&gt; this.#token() to GithubClient; core/github/client.ts awaits this.#token() inside its request path; readGhToken uses execFile('gh', ...) with no cache.
- Rule: expected practice: keep a token in memory for the length of a job instead of spawning a process per request
- Proposed change: Cache the token in memory for a few minutes, dropping it on a 401 and on disconnect.
- Possible speed-up, not measured.

### A5-012: Companion replies are rescanned from the start on every socket chunk

**Status: fixed 2026-12-27; not measured** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/liveChannel.ts`
- Claim: askLive searches the whole accumulated reply for the newline after each chunk, which is quadratic in the reply size.
- Evidence: socket.on('data') does text += chunk; text.indexOf('\n'). Replies may be up to LIVE_REPLY_LIMIT = 16 MB; possible speed-up only for large replies, not measured.
- Rule: expected practice: search only the new chunk and add its offset.
- Proposed change: Use chunk.indexOf('\n') plus the previous length.
- Speed-up argued from complexity, not measured.

### A5-013: Asset searches run one extra prepared query per result row

**Status: fixed 2026-12-27; 303 to 6 ms over 20,000 asset paths** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/packIntelReader.ts`
- Claim: findAssets and assets prepare and run a second statement for every path, although one join would return both.
- Evidence: #uriFor() calls db.prepare(...).get(path) per path. LocaleNames.locales() and #load() call findAssets(null, 'lang/', null, 100000), which matches every lang file of every mod (533 mods on the large test pack), all on the main process.
- Rule: expected practice: join asset_sources in the listing query.
- Proposed change: Select kind and location in the listing query and build the uri from the row.
- Speed-up argued from complexity, not measured.

### A5-014: Item detail scans the whole tag_entries table

**Status: fixed 2026-12-27; 9.2 to 0.36 ms over 158,000 tag entries** · Severity low · Effort small · Risk low

- Where: `app/src/main/services/packIntelReader.ts`
- Claim: The OR with LIKE stops SQLite using the entry index, so every item detail or tooltip is a full table scan.
- Evidence: tag_entries has index tag_entries_by_entry (storage/indexDb.ts). EXPLAIN QUERY PLAN on that schema in an in-memory database returns 'SCAN tag_entries' for this query. the recorded performance pass finding 8 counts 158,593 tag entries on the large test pack.
- Rule: expected practice: per-item lookups use an index.
- Proposed change: Split into an equality lookup and a range lookup (entry &gt;= '{"id":"x"' and &lt; its upper bound), each using the index, or store the plain entry id in its own column.
- Speed-up argued from complexity, not measured.

### A5-016: Some analysis loops run without yielding

**Status: fixed 2026-12-29: the conflict loops yield since 2026-12-28 (longest block 150 ms to 25 ms). The full conflict list blocks a median 52 ms on a repeat call, and 119 ms on the first call of a session instead of 718 ms, since the tag catalog now arrives from its worker in parts; the list is the same, byte for byte. Measured and left alone: the conflict lookup for one recipe blocks under 77 ms and the raw material tree under 60 ms. Not measured: the recipe loop for conflicts read from the game, since the test pack has no such export** · Severity low

- Where: `app/src/main/services/packAnalysis.ts`
- Claim: The recipe graph tree, the conflict lookup and the recipe loop for conflicts from the game run without yielding to other work.
- Evidence: Met during the fix session on 2026-12-28. Found during the fix session, not by the audit.
- Proposed change: Measure on a large pack, then slice the loops that block.
