import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useConnection } from "@/features/connection/connection-context";
import { getHonchoClient } from "@/lib/honcho";

export function MemoryPage() {
  const { config } = useConnection();
  const honcho = getHonchoClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [activePeer, setActivePeer] = useState(config?.peerName ?? "user");

  const representationQuery = useQuery({
    queryKey: ["memory-rep", activePeer],
    queryFn: async () => {
      const peer = await honcho.peer(activePeer);
      return peer.representation();
    },
    enabled: !!activePeer,
  });

  const conclusionsQuery = useQuery({
    queryKey: ["memory-conclusions", activePeer],
    queryFn: async () => {
      const peer = await honcho.peer(activePeer);
      const page = await peer.conclusions.list({ size: 30 });
      return page.items;
    },
    enabled: !!activePeer,
  });

  const searchMutation = useQuery({
    queryKey: ["memory-search", activePeer, searchQuery],
    queryFn: async () => {
      const peer = await honcho.peer(activePeer);
      return peer.conclusions.query(searchQuery, 10);
    },
    enabled: searchQuery.length > 2,
  });

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="border-b border-border px-6 py-4">
        <h2 className="text-xl font-semibold">Memory</h2>
        <p className="text-sm text-muted-foreground">
          Browse conclusions and representation — mirrors Hermes{" "}
          <code className="rounded bg-muted px-1">honcho_search</code> /{" "}
          <code className="rounded bg-muted px-1">honcho_profile</code>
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
                <div key={c.id} className="rounded-md border border-border p-2 text-sm">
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
              <div key={c.id} className="rounded-md border border-border p-2 text-sm">
                <p>{c.content}</p>
                <p className="mt-1 text-xs text-muted-foreground">{c.createdAt}</p>
              </div>
            )) ?? <p className="text-sm text-muted-foreground">No conclusions yet.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
