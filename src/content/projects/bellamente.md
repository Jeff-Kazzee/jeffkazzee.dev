---
title: Bellamente
description: A local memory store for AI agents with a record of each recall.
tags: [agents, memory, open-source]
stack: [TypeScript, Python, npm, PyPI]
repoUrl: https://github.com/The-Little-AI-Company/bellamente
liveUrl: https://the-little-ai-company.github.io/bellamente/
date: 2026-08-15
featured: false
order: 30
status: deprecated
verified: 2026-12-12
---
**Archived.** I’ve stopped developing Bellamente. I keep the source and documentation available for reference.

A context window is not memory. It's a desk that gets cleared when the session ends.

Bellamente stores durable facts on your own machine instead of in a hosted vector database you can't see into. It recalls them by meaning rather than by keyword, and it logs every recall, so you can read what the agent actually looked at. It ships on npm and PyPI under the MIT license.

## Why I built it

The agents I use forget everything between sessions, and every hosted answer wanted my working notes on someone else's server. This was the smallest thing that fixed both problems.
