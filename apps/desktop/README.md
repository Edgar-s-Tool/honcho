# Hermes Desktop

Cross-platform **Hermes Agent** desktop client with **Honcho memory** integration.

Built with Tauri v2, React 19, and `@honcho-ai/sdk`.

## Features

- **Connection wizard** — Cloud or local; **one scoped API key per AI peer**
- **Agent switcher** — swap active agent (and scoped key) from sidebar
- **Key minting** — admin key → `POST /v3/keys` per peer, or paste from dashboard
- **Dialectic Chat** — SSE streaming via Honcho (same engine as Hermes `honcho_context`)
- **Explorer** — Peers, sessions, messages, get-context
- **Memory** — Conclusions list, semantic search, peer representation
- **Desktop polish** — System tray, native menu, window state persistence, secure credential store

## Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [pnpm](https://pnpm.io/) 9+
- [Rust](https://rustup.rs/) stable
- [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS

## Hermes CLI sync

Configure Honcho memory for Hermes from the terminal:

```bash
hermes memory setup honcho
```

Or point at this app's connection settings via `~/.hermes/honcho.json`.

## 1Password

Load Honcho keys via `@1password/sdk` and `op://` secret references.

**App:** Connection wizard → 1Password → enter refs; auth via desktop app or service account.

**CLI:**

```bash
cd apps/desktop
cp .env.example .env   # OP_SERVICE_ACCOUNT_TOKEN + HONCHO_OP_SCOPED_REF
pnpm op:cloud-test
```

## Development

From the monorepo root:

```bash
# Build TypeScript SDK first
cd sdks/typescript && pnpm install && pnpm build && cd ../..

# Install desktop deps
pnpm install

# Run in dev mode
cd apps/desktop
pnpm tauri dev
```

Web-only frontend (no Tauri shell):

```bash
cd apps/desktop
pnpm dev
```

## Build

```bash
cd apps/desktop
pnpm tauri build
```

Artifacts appear under `src-tauri/target/release/bundle/`.

## Project skills & MCP

Installed for development in this repo:

| Resource | Purpose |
|----------|---------|
| `.cursor/mcp.json` | Tauri MCP server (`@hypothesi/tauri-mcp-server`) |
| `.claude/skills/hermes-desktop` | This app's architecture guide |
| `.claude/skills/hermes-agent` | Hermes Agent CLI, gateway, surfaces |
| `.claude/skills/hermes-honcho-memory` | Honcho memory provider for Hermes |
| `.claude/skills/desktop-app` | Tauri/Electron patterns |

## Architecture

```
apps/desktop/
├── src/                 # React UI
│   ├── features/        # connection, chat, explorer, conclusions
│   └── lib/             # Honcho client, credentials
└── src-tauri/           # Rust: tray, store, health check
```

Honcho API is accessed via `@honcho-ai/sdk` from `sdks/typescript/`.
