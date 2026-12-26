---
title: Interfaces reference
description: The interfaces through which the parts of TALIA, its tools and its extensions talk to each other.
sidebar:
  label: Overview
  order: 1
---

This reference lists the interfaces a contributor or module author works against. It covers the channels between the renderer and the main process, the settings file, the MCP tools, the extension hook and the live channel to a running game. Each page is written from the source under `app/`, and the declaring file stays the exact contract.

- [IPC channels](/talia/interfaces/ipc-channels/): every invoke channel and event between the renderer and the main process.
- [Settings keys](/talia/interfaces/settings-keys/): the keys of the settings file, with their defaults.
- [MCP tools](/talia/interfaces/mcp-tools/): the tools the built-in MCP server offers.
- [Extension hook](/talia/interfaces/extension-hook/): how a build adds code from an extension folder.
- [Live channel](/talia/interfaces/live-channel/): how the app talks to a running game.
