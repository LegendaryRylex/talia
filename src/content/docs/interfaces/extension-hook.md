---
title: Extension hook
description: How TALIA_EXTENSIONS builds a private extension folder into the app at build time.
sidebar:
  order: 5
---

The extension hook lets a build include code that is not in `app/`. It adds IPC channels, their main-process handlers and renderer commands. It is resolved when the app is built, so there is no plugin loading at runtime.

## The variable

`app/electron.vite.config.ts` reads the `TALIA_EXTENSIONS` environment variable when Vite loads the config, both for `npm run dev` and for a build. Set it to the path of a private extension folder. The build looks in the `app/` subfolder of that path.

## What the folder provides

Three files are required. Each replaces a stub through an import alias that applies to the main, preload and renderer builds.

| Alias | File in the extension folder | Stub used when unset |
|---|---|---|
| `@extensions/shared` | `app/shared.ts` | `app/src/shared/extensionContract.ts` |
| `@extensions/main` | `app/main.ts` | `app/src/main/extensions.ts` |
| `@extensions/renderer` | `app/renderer.ts` | `app/src/renderer/src/extensions.ts` |

The build also dedupes `zod`, so the extension and the app share one copy. In dev, the Vite server is allowed to read files from the extension folder.

## IPC contract

`shared.ts` exports `extensionContract`, a set of channels with a zod schema for each input and output.

```ts
export type ContractFragment = Record<string, { input: z.ZodType; output: z.ZodType }>
```

It is spread into `ipcContract` in `app/src/shared/ipc.ts` with the app's own channels, so extension channels are validated the same way. See [IPC channels](/talia/interfaces/ipc-channels/).

## Main process

`main.ts` exports `extensionHandlers`. The app calls it once with an `ExtensionHost` and merges the returned handlers, one per extension channel, into its own.

```ts
export function extensionHandlers(host: ExtensionHost): Record<never, never>
```

The signature above is the stub's, which adds no channels. `ExtensionHost` in `app/src/main/services/extensionHost.ts` is what an extension gets from the app.

| Member | Purpose |
|---|---|
| `packRoot()` | The open pack's folder, or `null` |
| `readOnly()` | Why the workspace is read-only, or `null` |
| `questBook()` | The loaded quest book, or `null` |
| `setProblems(source, files)` | Publish diagnostics under a source name |
| `onPackOpened(listener)` | Called with the pack root when a pack opens |
| `onPackClosed(listener)` | Called when the pack closes |
| `onFilesChanged(listener)` | Called with the paths of changed files |

An error thrown by one of these listeners is logged and does not stop the others.

## Renderer

`renderer.ts` exports `extensionCommands`, which is appended to the app's command list.

```ts
export const extensionCommands: Command[]
```

`Command` is declared in `app/src/renderer/src/commands.ts`. It needs `id`, `title` and `run`, and can set keys, aliases and visibility conditions.

## Without the variable

The aliases point at the stubs: an empty contract, no handlers and no commands. `app/tsconfig.base.json` and `app/vitest.config.ts` always map the aliases to the stubs, so type checking and tests from `app/` never include an extension.
