---
title: PS5 Agent Remote
description: Use a Windows PC to see your PS5 screen, search your library and control the console from a browser or an AI agent.
tags: [agents, mcp, games]
stack: [Python, MCP, chiaki-ng, PyAV]
repoUrl: https://github.com/Jeff-Kazzee/ps5-agent-remote
date: 2026-11-03
featured: true
status: beta
releaseUrl: https://github.com/Jeff-Kazzee/ps5-agent-remote/releases/tag/v0.3.1
order: 2
verified: 2026-12-30
---
I built this for people who find a mouse easier to use than a controller. It connects a Windows PC to a real PS5 over Remote Play. A browser shows the console screen and lets you use the sticks and buttons with one mouse.

An AI agent can use the same session through MCP. Ask it to search your library, type a title or check a price in the PlayStation Store.

## What I’ve tested

I’ve tried the Windows beta on one PS5 and one laptop. I haven’t tested it with disabled players yet. Menus and slow games give an agent time to read the screen. Fast combat is another story.

## What happened when it played a game

The first game test was Terraria. The agent worked out the controls on its own by pressing buttons and reading the frames. It mined through a wall and killed a zombie. Then it died five times at night, because the game keeps running while the agent thinks. Menus, the store and slow games work. Fast combat needs a faster loop.

## How it works

The server owns one Remote Play session, and the browser page and the agent share it. The Remote Play engine is chiaki-ng's protocol library compiled into a small native bridge, so it keeps up with PS5 firmware changes. Video is decoded with PyAV. Everything stays on your computer and your home network. The server listens on 127.0.0.1 only, and the only internet calls are PSN lookups to Sony.

## Limits

- The native library requires Windows. The Windows beta includes the bridge for Remote Play.
- Video apps such as YouTube and Netflix send Remote Play a black picture on purpose. Buttons still work.
- One Remote Play session at a time, and no consoles with a login passcode yet.
- Agents are told never to complete a purchase without asking. For a hard stop, turn on the PS5's password at checkout.

The server, web remote and agent tools are MIT. The native Remote Play engine is AGPL, because chiaki-ng is. Not affiliated with or endorsed by Sony Interactive Entertainment.
