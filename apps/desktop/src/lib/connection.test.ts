import { describe, expect, it } from "vitest";
import { connectionLabel, toHonchoConfig } from "./connection";

describe("connection", () => {
  it("builds honcho config", () => {
    const config = {
      mode: "cloud" as const,
      baseUrl: "https://api.honcho.dev",
      apiKey: "test-key",
      workspaceId: "hermes",
      peerName: "user",
      aiPeer: "hermes",
    };
    expect(toHonchoConfig(config)).toEqual({
      apiKey: "test-key",
      baseURL: "https://api.honcho.dev",
      workspaceId: "hermes",
    });
    expect(connectionLabel(config)).toBe("Cloud · hermes");
  });
});
