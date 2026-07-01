import { useMutation, useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useConnection } from "@/features/connection/connection-context";
import { getActiveAiPeer, getHonchoClient } from "@/lib/honcho";
import { queryKeys } from "@/lib/query-keys";

const REASONING_LEVELS = ["minimal", "low", "medium", "high", "max"] as const;

export function DialecticChatPage() {
  const { config } = useConnection();
  const honcho = getHonchoClient();
  const activeAiPeer = getActiveAiPeer();
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [reasoningLevel, setReasoningLevel] =
    useState<(typeof REASONING_LEVELS)[number]>("low");
  const [sessionId, setSessionId] = useState("");
  const [peerId, setPeerId] = useState(activeAiPeer);
  const abortRef = useRef(false);
  const streamAbortRef = useRef<AbortController | null>(null);

  const peersQuery = useQuery({
    queryKey: queryKeys.peers(honcho.workspaceId),
    queryFn: async () => {
      const page = await honcho.peers({ size: 20 });
      return page.items;
    },
  });

  const chatMutation = useMutation({
    mutationFn: async () => {
      abortRef.current = false;
      setStreaming(true);
      setResponse("");
      const peer = await honcho.peer(peerId);
      let acc = "";
      const controller = new AbortController();
      streamAbortRef.current = controller;
      const targetPeerId =
        config?.peerName && peerId === activeAiPeer ? config.peerName : undefined;

      try {
        const stream = await peer.chatStream(query, {
          reasoningLevel,
          session: sessionId || undefined,
          signal: controller.signal,
          target: targetPeerId,
        });

        for await (const chunk of stream) {
          acc += chunk;
          setResponse(acc);
        }
      } catch (error) {
        if (abortRef.current) {
          return acc;
        }
        throw error;
      } finally {
        streamAbortRef.current = null;
      }

      return acc;
    },
    onSettled: () => setStreaming(false),
  });

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border px-6 py-4">
        <h2 className="text-xl font-semibold">Dialectic Chat</h2>
        <p className="text-sm text-muted-foreground">
          Active scoped key: <code className="rounded bg-muted px-1">{activeAiPeer}</code> —
          queries this AI peer&apos;s Honcho representation.
        </p>
      </header>
      <div className="flex flex-1 flex-col gap-4 overflow-hidden p-6">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="space-y-1">
            <Label>Peer</Label>
            <Input
              list="peer-options"
              value={peerId}
              onChange={(e) => setPeerId(e.target.value)}
            />
            <datalist id="peer-options">
              {peersQuery.data?.map((p) => (
                <option key={p.id} value={p.id} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1">
            <Label>Session scope (optional)</Label>
            <Input value={sessionId} onChange={(e) => setSessionId(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Reasoning level</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={reasoningLevel}
              onChange={(e) =>
                setReasoningLevel(e.target.value as (typeof REASONING_LEVELS)[number])
              }
            >
              {REASONING_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="What do you know about my preferences?"
          className="min-h-[100px]"
        />

        <div className="flex gap-2">
          <Button
            onClick={() => void chatMutation.mutate()}
            disabled={streaming || !query.trim()}
          >
            {streaming ? "Streaming…" : "Ask"}
          </Button>
          {streaming && (
            <Button
              variant="outline"
              onClick={() => {
                abortRef.current = true;
                streamAbortRef.current?.abort();
              }}
            >
              Stop
            </Button>
          )}
        </div>

        <Card className="flex-1 overflow-hidden">
          <CardContent className="h-full overflow-auto p-4">
            {response ? (
              <div className="prose prose-invert max-w-none text-sm">
                <ReactMarkdown>{response}</ReactMarkdown>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Responses stream via Honcho Dialectic (SSE).
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
