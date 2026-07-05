import { Wand2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AgentSwitcher } from "@/features/connection/agent-switcher";
import { useConnection } from "@/features/connection/connection-context";
import { getActiveAgent } from "@/lib/connection";

function maskKey(key: string): string {
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

export function SettingsPage() {
  const { config, disconnect, mintScopedKey, updateConfig } = useConnection();
  const [adminKey, setAdminKey] = useState(config?.adminApiKey ?? "");
  const [error, setError] = useState<string | null>(null);
  const [minting, setMinting] = useState(false);

  if (!config) return null;

  const active = getActiveAgent(config);

  const handleRotateActive = async () => {
    if (!adminKey) {
      setError("Enter admin key to rotate scoped keys.");
      return;
    }
    setMinting(true);
    setError(null);
    try {
      const newKey = await mintScopedKey({
        adminApiKey: adminKey,
        aiPeer: active.aiPeer,
        baseUrl: config.baseUrl,
        workspaceId: config.workspaceId,
      });
      const agents = config.agents.map((a) =>
        a.aiPeer === active.aiPeer ? { ...a, scopedApiKey: newKey } : a,
      );
      await updateConfig({ ...config, adminApiKey: adminKey, agents });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rotation failed");
    } finally {
      setMinting(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-auto">
      <header className="border-b border-border px-6 py-4">
        <h2 className="text-xl font-semibold">Settings</h2>
      </header>
      <div className="space-y-4 p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Connection</CardTitle>
            <CardDescription>
              Hermes CLI: <code>hermes memory setup honcho</code> ·{" "}
              <code>~/.hermes/honcho.json</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <span className="text-muted-foreground">Mode:</span> {config.mode}
            </p>
            <p>
              <span className="text-muted-foreground">Base URL:</span> {config.baseUrl}
            </p>
            <p>
              <span className="text-muted-foreground">Workspace:</span> {config.workspaceId}
            </p>
            <p>
              <span className="text-muted-foreground">User peer:</span> {config.peerName}
            </p>
            <AgentSwitcher />
            <Button variant="outline" onClick={() => void disconnect()}>
              Change connection
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Scoped keys (one per AI peer)</CardTitle>
            <CardDescription>
              Runtime uses only the active agent&apos;s peer-scoped key. Admin key is for minting
              only.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground" htmlFor="adminRotate">
                Admin key (mint / rotate)
              </label>
              <Input
                id="adminRotate"
                type="password"
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                placeholder="Workspace or admin key"
              />
            </div>
            <ul className="space-y-2 text-sm">
              {config.agents.map((agent) => (
                <li
                  key={agent.aiPeer}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                >
                  <span>
                    {agent.aiPeer}
                    {agent.aiPeer === config.activeAgentId && (
                      <span className="ml-2 text-xs text-primary">active</span>
                    )}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {agent.scopedApiKey ? maskKey(agent.scopedApiKey) : "—"}
                  </span>
                </li>
              ))}
            </ul>
            <Button
              variant="secondary"
              disabled={minting || !adminKey}
              onClick={() => void handleRotateActive()}
            >
              <Wand2 className="mr-2 h-4 w-4" />
              {minting ? "Rotating…" : `Rotate key for ${active.aiPeer}`}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
