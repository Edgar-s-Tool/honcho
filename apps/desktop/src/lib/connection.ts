import type { HonchoConfig } from "@honcho-ai/sdk";

export type ConnectionMode = "cloud" | "local";

export interface ConnectionConfig {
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

export function toHonchoConfig(config: ConnectionConfig): HonchoConfig {
  return {
    apiKey: config.apiKey,
    baseURL: config.baseUrl.replace(/\/$/, ""),
    workspaceId: config.workspaceId,
  };
}

export function connectionLabel(config: ConnectionConfig): string {
  return `${config.mode === "cloud" ? "Cloud" : "Local"} · ${config.workspaceId}`;
}
