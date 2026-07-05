export const queryKeys = {
  connection: ["connection"] as const,
  workspaces: ["workspaces"] as const,
  peers: (workspaceId: string) => ["peers", workspaceId] as const,
  sessions: (workspaceId: string) => ["sessions", workspaceId] as const,
  peer: (workspaceId: string, peerId: string) => ["peer", workspaceId, peerId] as const,
  session: (workspaceId: string, sessionId: string) =>
    ["session", workspaceId, sessionId] as const,
  messages: (workspaceId: string, sessionId: string) =>
    ["messages", workspaceId, sessionId] as const,
  conclusions: (workspaceId: string, peerId: string) =>
    ["conclusions", workspaceId, peerId] as const,
  representation: (workspaceId: string, peerId: string) =>
    ["representation", workspaceId, peerId] as const,
};
