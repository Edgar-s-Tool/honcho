import { Honcho } from "@honcho-ai/sdk";
import type { ConnectionConfig } from "./connection";
import { toHonchoConfig } from "./connection";

let client: Honcho | null = null;
let activeConfig: ConnectionConfig | null = null;

export function getHonchoClient(): Honcho {
  if (!client) {
    throw new Error("Honcho client not initialized. Connect first.");
  }
  return client;
}

export function getActiveConfig(): ConnectionConfig | null {
  return activeConfig;
}

export function initHonchoClient(config: ConnectionConfig): Honcho {
  activeConfig = config;
  client = new Honcho(toHonchoConfig(config));
  return client;
}

export function resetHonchoClient(): void {
  client = null;
  activeConfig = null;
}
