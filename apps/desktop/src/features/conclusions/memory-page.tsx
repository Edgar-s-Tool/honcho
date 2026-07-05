import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useConnection } from "@/features/connection/connection-context";
import { getActiveAiPeer, getHonchoClient } from "@/lib/honcho";
import { queryKeys } from "@/lib/query-keys";

export function MemoryPage() {
  const { config } = useConnection();
  const honcho = getHonchoClient();
  const workspaceId = config?.workspaceId ?? honcho.workspaceId;
  const activeAiPeer = getActiveAiPeer();
  const [searchQuery, setSearchQuery] = useState("");
  const [activePeer, setActivePeer] = useState(config?.peerName ?? "user");

  const representationQuery = useQuery({
    queryKey: [...queryKeys.representation(workspaceId, activePeer), activeAiPeer],
    queryFn: async () => {
      const ai = await honcho.peer(activeAiPeer);
      return ai.representation({ target: activePeer });
    },
    enabled: !!activePeer,
  });

  const conclusionsQuery = useQuery({
    queryKey: [...queryKeys.conclusions(workspaceId, activePeer), activeAiPeer],
    queryFn: async () => {
      const ai = await honcho.peer(activeAiPeer);
      const page = await ai.conclusionsOf(activePeer).list({ size: 30 });
      return page.items;
    },
    enabled: !!activePeer,
  });

  const searchMutation = useQuery({
    queryKey: ["memory-search", workspaceId, activeAiPeer, activePeer, searchQuery],
    queryFn: async () => {
      const ai = await honcho.peer(activeAiPeer);
      return ai.conclusionsOf(activePeer).query(searchQuery, 10);
    },
    enabled: searchQuery.length > 2,
  });

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="border-b border-border px-6 py-4">
        <h2 className="text-xl font-semibold">Memory</h2>
        <p className="text-sm text-muted-foreground">
          Agent <code className="rounded bg-muted px-1">{activeAiPeer}</code> viewing user peer{" "}
          <code className="rounded bg-muted px-1">{activePeer}</code> via scoped key.
        </p>
      </header>
      <div className="flex-1 space-y-4 overflow-auto p-6">
        <div className="flex flex-wrap gap-2">
          <Input
            className="max-w-xs"
            value={activePeer}
            onChange={(e) => setActivePeer(e.target.value)}
            placeholder="Peer ID"
          />
          <Input
            className="max-w-sm flex-1"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Semantic search conclusions…"
          />
        </div>

        {searchQuery.length > 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Search results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {searchMutation.data?.map((c) => (
                <div
                  key={c.id}
                  className="rounded-md border border-border p-2 text-sm"
                >
                  {c.content}
                </div>
              )) ?? <p className="text-sm text-muted-foreground">Searching…</p>}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Peer representation</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap text-xs">
              {representationQuery.data ?? "—"}
            </pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">All conclusions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {conclusionsQuery.data?.map((c) => (
              <div
                key={c.id}
                className="rounded-md border border-border p-2 text-sm"
              >
                <p>{c.content}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.createdAt}
                </p>
              </div>
            )) ?? (
              <p className="text-sm text-muted-foreground">
                No conclusions yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
