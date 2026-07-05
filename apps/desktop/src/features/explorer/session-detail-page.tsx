import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useConnection } from "@/features/connection/connection-context";
import { getHonchoClient } from "@/lib/honcho";
import { queryKeys } from "@/lib/query-keys";

const route = getRouteApi("/_app/sessions/$sessionId");

export function SessionDetailPage() {
  const { sessionId } = route.useParams();
  const { config } = useConnection();
  const honcho = getHonchoClient();
  const queryClient = useQueryClient();
  const [content, setContent] = useState("");

  const messagesQuery = useQuery({
    queryKey: queryKeys.messages(honcho.workspaceId, sessionId),
    queryFn: async () => {
      const session = await honcho.session(sessionId);
      const page = await session.messages({ size: 50 });
      return page.items;
    },
  });

  const contextQuery = useQuery({
    queryKey: ["context", honcho.workspaceId, sessionId],
    queryFn: async () => {
      const session = await honcho.session(sessionId);
      const ctx = await session.context({ tokens: 2000, summary: true });
      const parts: string[] = [];
      if (ctx.summary) parts.push(`## Summary\n${ctx.summary.content}`);
      if (ctx.peerRepresentation) parts.push(`## Representation\n${ctx.peerRepresentation}`);
      if (ctx.messages.length) {
        parts.push(
          "## Messages\n" +
            ctx.messages.map((m) => `${m.peerId}: ${m.content}`).join("\n\n"),
        );
      }
      return parts.join("\n\n") || "No context available.";
    },
  });

  const addMessage = useMutation({
    mutationFn: async () => {
      const session = await honcho.session(sessionId);
      const peer = await honcho.peer(config?.peerName ?? "user");
      await session.addMessages([peer.message(content)]);
      setContent("");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.messages(honcho.workspaceId, sessionId),
      });
    },
  });

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="border-b border-border px-6 py-4">
        <h2 className="text-xl font-semibold">Session: {sessionId}</h2>
      </header>
      <div className="grid flex-1 gap-4 overflow-auto p-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {messagesQuery.data?.map((m) => (
            <Card key={m.id}>
              <CardContent className="p-3 text-sm">
                <span className="text-xs text-muted-foreground">{m.peerId}</span>
                <p className="mt-1">{m.content}</p>
              </CardContent>
            </Card>
          ))}
          <div className="flex gap-2">
            <Input
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Add message as user peer…"
              onKeyDown={(e) => e.key === "Enter" && void addMessage.mutate()}
            />
            <Button onClick={() => void addMessage.mutate()} disabled={!content.trim()}>
              Send
            </Button>
          </div>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Get Context</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap text-xs">
              {contextQuery.data ?? "Loading context…"}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
