import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AgentProfile, ConnectionConfig } from "@/lib/connection";
import {
  configHasScopedCredential,
  materializeConnectionSecrets,
} from "@/lib/connection";
import {
  checkAdminKey,
  checkHealth,
  clearConnection,
  loadConnection,
  saveConnection,
} from "@/lib/credentials";
import { initHonchoClient, resetHonchoClient, switchHonchoAgent } from "@/lib/honcho";
import { createScopedPeerKey, ensurePeerExists } from "@/lib/scoped-keys";

interface ConnectionContextValue {
  config: ConnectionConfig | null;
  isLoading: boolean;
  connect: (config: ConnectionConfig) => Promise<void>;
  disconnect: () => Promise<void>;
  testConnection: (config: ConnectionConfig) => Promise<boolean>;
  switchAgent: (aiPeer: string) => Promise<void>;
  mintScopedKey: (params: {
    adminApiKey: string;
    aiPeer: string;
    baseUrl: string;
    workspaceId: string;
  }) => Promise<string>;
  updateConfig: (config: ConnectionConfig) => Promise<void>;
}

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

export function ConnectionProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<ConnectionConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const saved = await loadConnection();
        if (!saved || cancelled) return;
        const resolved = await materializeConnectionSecrets(saved);
        if (cancelled) return;
        initHonchoClient(resolved);
        setConfig(saved);
      } catch (error) {
        console.error("Failed to load connection from 1Password:", error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const connect = useCallback(async (next: ConnectionConfig) => {
    if (
      !next.agents.length ||
      !(configHasScopedCredential(next) || next.mode === "local")
    ) {
      throw new Error("Add at least one AI agent with a scoped API key or op:// ref.");
    }
    const resolved = await materializeConnectionSecrets(next);
    const ok = await checkHealth(resolved);
    if (!ok) {
      throw new Error(
        "Could not verify the active agent's scoped key. Check peer ID and key scope.",
      );
    }
    initHonchoClient(resolved);
    await saveConnection(next);
    setConfig(next);
  }, []);

  const updateConfig = useCallback(
    async (next: ConnectionConfig) => {
      const resolved = await materializeConnectionSecrets(next);
      await saveConnection(next);
      switchHonchoAgent(resolved);
      setConfig(next);
      await queryClient.invalidateQueries();
    },
    [queryClient],
  );

  const switchAgent = useCallback(
    async (aiPeer: string) => {
      if (!config) return;
      const next = { ...config, activeAgentId: aiPeer };
      const resolved = await materializeConnectionSecrets(next);
      const ok = await checkHealth(resolved);
      if (!ok) {
        throw new Error(`Scoped key for agent "${aiPeer}" failed health check.`);
      }
      await updateConfig(next);
    },
    [config, updateConfig],
  );

  const mintScopedKey = useCallback(
    async (params: {
      adminApiKey: string;
      aiPeer: string;
      baseUrl: string;
      workspaceId: string;
    }) => {
      if (params.adminApiKey.trim()) {
        const adminOk = await checkAdminKey(params.baseUrl, params.adminApiKey);
        if (!adminOk) {
          throw new Error("Admin key is invalid or lacks workspace access.");
        }
      }
      await ensurePeerExists(
        params.baseUrl,
        params.adminApiKey,
        params.workspaceId,
        params.aiPeer,
      );
      const { key } = await createScopedPeerKey({
        baseUrl: params.baseUrl,
        adminApiKey: params.adminApiKey,
        workspaceId: params.workspaceId,
        peerId: params.aiPeer,
      });
      return key;
    },
    [],
  );

  const disconnect = useCallback(async () => {
    resetHonchoClient();
    await clearConnection();
    setConfig(null);
    await queryClient.clear();
  }, [queryClient]);

  const testConnection = useCallback(async (candidate: ConnectionConfig) => {
    const resolved = await materializeConnectionSecrets(candidate);
    return checkHealth(resolved);
  }, []);

  const value = useMemo(
    () => ({
      config,
      isLoading,
      connect,
      disconnect,
      testConnection,
      switchAgent,
      mintScopedKey,
      updateConfig,
    }),
    [
      config,
      isLoading,
      connect,
      disconnect,
      testConnection,
      switchAgent,
      mintScopedKey,
      updateConfig,
    ],
  );

  return <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>;
}

export function useConnection() {
  const ctx = useContext(ConnectionContext);
  if (!ctx) throw new Error("useConnection must be used within ConnectionProvider");
  return ctx;
}

export type { AgentProfile, ConnectionConfig };
