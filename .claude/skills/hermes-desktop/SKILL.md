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
| AI agent | `aiPeer` per host/profile | AI peer |
| **Auth** | one scoped key per `aiPeer` | `POST /v3/keys?workspace_id=&peer_id=` |
| Admin key | mint only, not runtime | workspace/admin JWT |

## Scoped keys (one per AI peer)

- Runtime Honcho client uses **only** the active agent's `scopedApiKey`
- `adminApiKey` is stored for minting/rotation, never passed to `@honcho-ai/sdk`
- Mint: `lib/scoped-keys.ts` → `POST /v3/keys`
- Switch agent: sidebar `AgentSwitcher` rebuilds SDK client with new key
- Cloud fallback: paste peer-scoped keys from app.honcho.dev/api-keys

## Config paths

1. `$HERMES_HOME/honcho.json`
2. `~/.hermes/honcho.json`
3. `~/.honcho/config.json`

## Dev

```bash
cd apps/desktop && pnpm install && pnpm tauri dev
```
