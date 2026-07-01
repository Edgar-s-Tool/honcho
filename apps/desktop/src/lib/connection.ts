import type { HonchoConfig } from "@honcho-ai/sdk";

export type ConnectionMode = "cloud" | "local";

/** One Hermes AI agent with its own Honcho peer-scoped API key. */
export interface AgentProfile {
  aiPeer: string;
  scopedApiKey: string;
  label?: string;
}

export interface ConnectionConfig {
  mode: ConnectionMode;
  baseUrl: string;
  workspaceId: string;
  /** Shared user peer across all agents (Hermes peerName). */
  peerName: string;
  /** Admin/workspace key — used only to mint scoped keys, never for runtime API calls. */
  adminApiKey?: string;
  agents: AgentProfile[];
  activeAgentId: string;
}

/** @deprecated Legacy single-key shape — migrated on load. */
export interface LegacyConnectionConfig {
  mode: ConnectionMode;
  baseUrl: string;
  apiKey: string;
  workspaceId: string;
  peerName: string;
  aiPeer: string;
}

export const CLOUD_DEFAULTS: Pick<ConnectionConfig, "baseUrl" | "workspaceId"> = {
  baseUrl: "https://api.honcho.dev",
  workspaceId: "hermes",
};

export const LOCAL_DEFAULTS: Pick<ConnectionConfig, "baseUrl" | "workspaceId"> = {
  baseUrl: "http://localhost:8000",
  workspaceId: "hermes",
};

export function getActiveAgent(config: ConnectionConfig): AgentProfile {
  const agent =
    config.agents.find((a) => a.aiPeer === config.activeAgentId) ?? config.agents[0];
  if (!agent) {
    throw new Error("No agent configured. Add at least one AI peer with a scoped key.");
  }
  return agent;
}

export function toHonchoConfig(config: ConnectionConfig): HonchoConfig {
  const agent = getActiveAgent(config);
  return {
    apiKey: agent.scopedApiKey,
    baseURL: config.baseUrl.replace(/\/$/, ""),
    workspaceId: config.workspaceId,
  };
}

export function connectionLabel(config: ConnectionConfig): string {
  const agent = getActiveAgent(config);
  const mode = config.mode === "cloud" ? "Cloud" : "Local";
  return `${mode} · ${agent.aiPeer}`;
}

export function migrateConnection(raw: unknown): ConnectionConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;

  if (Array.isArray(o.agents) && typeof o.activeAgentId === "string") {
    return o as unknown as ConnectionConfig;
  }

  // Legacy single apiKey format
  if (typeof o.apiKey === "string" && typeof o.baseUrl === "string") {
    const aiPeer = (o.aiPeer as string) || "hermes";
    return {
      mode: (o.mode as ConnectionMode) || "cloud",
      baseUrl: o.baseUrl as string,
      workspaceId: (o.workspaceId as string) || "hermes",
      peerName: (o.peerName as string) || "user",
      agents: [{ aiPeer, scopedApiKey: o.apiKey as string }],
      activeAgentId: aiPeer,
    };
  }

  return null;
}

export function createDefaultAgent(aiPeer = "hermes"): AgentProfile {
  return { aiPeer, scopedApiKey: "" };
}
