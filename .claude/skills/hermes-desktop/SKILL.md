---
name: hermes-desktop
description: Build the Hermes Agent desktop app in apps/desktop (Tauri v2 + React). Integrates Hermes chat, Honcho memory browsing, and connection management. Use when implementing Hermes desktop UI, Honcho peer/session views, or Tauri IPC for credentials.
allowed-tools: Read, Glob, Grep, Bash, Edit, Write
---

# Hermes Desktop App (Honcho Monorepo)

## Purpose

Cross-platform **Hermes Agent** desktop client with **Honcho memory** integration.

- Chat with Hermes (streaming)
- Honcho memory: peers, sessions, conclusions, representation
- Connection: Honcho Cloud (`api.honcho.dev`) or self-hosted (`localhost:8000`)
- Hermes config: `~/.hermes/config.yaml`, `hermes memory setup honcho`

## Architecture

- **Frontend**: React 19 + Vite + TanStack Router/Query + shadcn/ui
- **Shell**: Tauri v2 — keychain, tray, native menus
- **API**: `@honcho-ai/sdk` from `sdks/typescript/`

## Hermes + Honcho mapping

| Concept | Hermes | Honcho |
|---------|--------|--------|
| User | `peerName` in honcho.json | User peer |
| AI | `aiPeer` (default `hermes`) | AI peer |
| Sessions | `sessionStrategy` | Session |
| Tools | `honcho_profile`, `honcho_search`, `honcho_context`, `honcho_conclude` | API/SDK |

## Config paths

1. `$HERMES_HOME/honcho.json`
2. `~/.hermes/honcho.json`
3. `~/.honcho/config.json`

## Dev

```bash
cd apps/desktop && pnpm install && pnpm tauri dev
```
