import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useConnection } from "@/features/connection/connection-context";

export function SettingsPage() {
  const { config, disconnect } = useConnection();

  return (
    <div className="flex h-full flex-col overflow-auto">
      <header className="border-b border-border px-6 py-4">
        <h2 className="text-xl font-semibold">Settings</h2>
      </header>
      <div className="space-y-4 p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hermes + Honcho</CardTitle>
            <CardDescription>
              Sync CLI with <code>hermes memory setup honcho</code> or edit{" "}
              <code>~/.hermes/honcho.json</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <span className="text-muted-foreground">Mode:</span> {config?.mode}
            </p>
            <p>
              <span className="text-muted-foreground">Base URL:</span> {config?.baseUrl}
            </p>
            <p>
              <span className="text-muted-foreground">Workspace:</span> {config?.workspaceId}
            </p>
            <p>
              <span className="text-muted-foreground">User peer:</span> {config?.peerName}
            </p>
            <p>
              <span className="text-muted-foreground">AI peer:</span> {config?.aiPeer}
            </p>
            <Button variant="outline" onClick={() => void disconnect()}>
              Change connection
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Keyboard shortcuts</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p>
              <kbd className="rounded bg-muted px-1">Ctrl/Cmd+K</kbd> — Command palette (coming
              soon)
            </p>
            <p className="mt-1">
              <kbd className="rounded bg-muted px-1">Ctrl/Cmd+,</kbd> — Settings
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
