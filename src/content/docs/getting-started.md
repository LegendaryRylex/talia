---
title: Getting started
description: The toolchain and the npm scripts for running, testing and building TALIA.
sidebar:
  order: 2
---

This page assumes you already have the source. Run every command from `app/`. The app is Windows first, and the installer targets Windows only.

## Toolchain

`app/package.json` requires Node.js `>=22.12.0`. It pins these versions, among others.

| Package | Version |
|---|---|
| `electron-vite` | 6.0.0-beta.5 |
| `vite` | 8.3.5 |
| `typescript` | 7.0.2 |
| `react` | 19.3.0 |
| `monaco-editor` | 0.57.0 |
| `three` | 0.186.1 |
| `vitest` | 5.0.5 |
| `electron-builder` | 26.15.3 |

You only need Java to build the companion mod. Each target under `app/companion/` has its own Gradle wrapper.

| Target | Java | Gradle | NeoForge |
|---|---|---|---|
| `neoforge-1.21.1` | 21 | 9.7.1 | 21.1.249 |
| `neoforge-26.1.2` | 25 | 9.6.1 | 26.1.2.109 |

Both targets use the `net.neoforged.moddev` Gradle plugin 2.0.142.

## Install

```sh
npm install
```

## Run in development

```sh
npm run dev
```

This runs `electron-vite dev`. `app/electron.vite.config.ts` builds the main process (with the MCP bridge as a second entry), the preload script and the React renderer.

`npm start` runs `electron-vite preview`, which starts the built app.

### Where development data goes

An unpackaged app keeps everything it writes in `app/.talia-data/`, which git ignores. The `TALIA_DATA_DIR` environment variable or the `--data <folder>` launch argument points it somewhere else.

A packaged app uses `data` next to the executable, or the folder named in `data-location.txt` there. If that folder can't be written, it uses a per-user folder. The logic is in `app/src/main/services/dataRoot.ts`.

## Type-check

```sh
npm run typecheck
```

This runs `tsc --noEmit` twice. `tsconfig.node.json` covers the main process, preload, shared code, tool adapters and tests. `tsconfig.web.json` covers the renderer and shared code.

## Test

```sh
npm test
```

This runs `vitest run` over `test/**/*.test.ts` in a Node environment. Some tests run `git`, so have it on your `PATH`.

Some suites read real game files from your machine. They skip when their variable is unset.

| Variable | Value |
|---|---|
| `TALIA_CORPUS` | Path to a JSON manifest of jar entries, files and region chunks with their hashes. The NBT and region round-trip suites read it. |
| `TALIA_FIXTURES` | Path to a JSON file that names game jars, instances, worlds and files. The suites that check behaviour and version facts against real files read it. |
| `TALIA_BUILDER_SESSIONS` | Folders that hold builder draft files, separated by `;`. One suite checks that every draft loads unchanged. |

`app/` ships neither JSON file. The schema each suite expects is in the test that reads it, mostly under `app/test/corpus/`. Setting `TALIA_CORPUS` or `TALIA_FIXTURES` raises the test timeout from 5 to 60 seconds.

### Generator schemas

```sh
npm run schemas
```

The files under `app/schemas/` are generated from the generator definitions, and `test/schemaFiles.test.ts` compares the two. This script runs that test with `-u` to rewrite the files. Run it after you change a definition, and don't edit the files by hand.

## Build

```sh
npm run build
```

This runs `electron-vite build` and writes the bundle to `out/`. The build reads two environment variables.

- `TALIA_BUILD` is a build stamp. The installer script sets it.
- `TALIA_EXTENSIONS` names a private extension folder to build in. Leave it unset and the build uses the stubs in `app/`. See [the extension hook](/talia/interfaces/extension-hook/).

## Build the companion mod

```sh
npm run companion
```

`app/companion/build.mjs` builds every `neoforge-*` target with the app's version number. It empties `app/resources/companion/` and copies the new jars there. A development copy installs the companion from that folder, and the installer packages it, so run this before either.

## Build the installer

| Script | What it builds |
|---|---|
| `npm run dist` | The NSIS installer and the portable zip |
| `npm run dist:installer` | The installer alone |
| `npm run dist:preview` | The installer alone, uncompressed and without differential packaging, for a faster build |

All three run `app/installer/dist.mjs`. It sets `TALIA_BUILD` to the current time, builds the app, then runs `electron-builder` with `--publish never` using `app/electron-builder.yml`.

The output goes to `release/`. The script also writes `release/latest.json`, which holds the version, build stamp, installer name, SHA-256, size and the release notes from `CHANGELOG.md`. It then deletes old builds from `release/`, keeping the newest three versions and the newest `x.y.0`.
