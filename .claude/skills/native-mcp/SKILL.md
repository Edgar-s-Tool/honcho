---
name: native-mcp
description: Hermes Agent built-in MCP client — connect servers, register tools (stdio/HTTP). Use when configuring MCP for Hermes desktop or gateway.
allowed-tools: Read, Glob, Grep, Bash, Edit, Write
---

# Native MCP Client

See `hermes-agent` skill references/native-mcp.md for full documentation.

Hermes Agent connects to MCP servers at startup via `~/.hermes/config.yaml` → `mcp_servers`.

```yaml
mcp_servers:
  time:
    command: "uvx"
    args: ["mcp-server-time"]
```

CLI: `hermes mcp add`, `hermes mcp list`, `hermes mcp test`, `hermes mcp configure`.
