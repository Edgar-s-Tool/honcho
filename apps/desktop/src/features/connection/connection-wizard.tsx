import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CLOUD_DEFAULTS,
  type ConnectionConfig,
  type ConnectionMode,
  LOCAL_DEFAULTS,
} from "@/lib/connection";
import { useConnection } from "./connection-context";

const defaultsForMode = (mode: ConnectionMode) =>
  mode === "cloud" ? CLOUD_DEFAULTS : LOCAL_DEFAULTS;

export function ConnectionWizard() {
  const { connect, testConnection } = useConnection();
  const [mode, setMode] = useState<ConnectionMode>("cloud");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState(CLOUD_DEFAULTS.baseUrl);
  const [workspaceId, setWorkspaceId] = useState(CLOUD_DEFAULTS.workspaceId);
  const [peerName, setPeerName] = useState("user");
  const [aiPeer, setAiPeer] = useState("hermes");
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const buildConfig = (): ConnectionConfig => ({
    mode,
    baseUrl,
    apiKey,
    workspaceId,
    peerName,
    aiPeer,
  });

  const handleModeChange = (next: ConnectionMode) => {
    setMode(next);
    const defaults = defaultsForMode(next);
    setBaseUrl(defaults.baseUrl);
    setWorkspaceId(defaults.workspaceId);
    setError(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setError(null);
    try {
      const ok = await testConnection(buildConfig());
      if (!ok) setError("Connection failed. Verify API key and server URL.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Connection test failed");
    } finally {
      setTesting(false);
    }
  };

  const handleConnect = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await connect(buildConfig());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to connect");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Hermes Desktop</CardTitle>
          <CardDescription>
            Connect to Honcho memory for your Hermes agent — cloud or self-hosted.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={mode} onValueChange={(v) => handleModeChange(v as ConnectionMode)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="cloud">Honcho Cloud</TabsTrigger>
              <TabsTrigger value="local">Self-hosted</TabsTrigger>
            </TabsList>
            <TabsContent value="cloud" className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Use your API key from{" "}
                <a href="https://app.honcho.dev/api-keys" className="text-primary underline">
                  app.honcho.dev
                </a>
                . Run <code className="rounded bg-muted px-1">hermes memory setup honcho</code> to
                sync CLI config.
              </p>
            </TabsContent>
            <TabsContent value="local" className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Point at your local Honcho server (default{" "}
                <code className="rounded bg-muted px-1">http://localhost:8000</code>).
              </p>
            </TabsContent>
          </Tabs>

          <div className="space-y-2">
            <Label htmlFor="baseUrl">Base URL</Label>
            <Input id="baseUrl" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key</Label>
            <Input
              id="apiKey"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="honcho_..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="workspace">Workspace</Label>
              <Input
                id="workspace"
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="peerName">User peer</Label>
              <Input id="peerName" value={peerName} onChange={(e) => setPeerName(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="aiPeer">AI peer (Hermes)</Label>
            <Input id="aiPeer" value={aiPeer} onChange={(e) => setAiPeer(e.target.value)} />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={() => void handleTest()} disabled={testing || !apiKey}>
              {testing ? "Testing…" : "Test connection"}
            </Button>
            <Button
              className="flex-1"
              onClick={() => void handleConnect()}
              disabled={submitting || !apiKey}
            >
              {submitting ? "Connecting…" : "Connect"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
