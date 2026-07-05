import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ConnectionConfig } from "./connection";
import { checkHealth } from "./credentials";

const invokeMock = vi.fn();

vi.mock("@tauri-apps/api/core", () => ({
	invoke: (...args: unknown[]) => invokeMock(...args),
}));

describe("credentials", () => {
	const config: ConnectionConfig = {
		mode: "cloud",
		baseUrl: "https://api.honcho.dev",
		workspaceId: "hermes",
		peerName: "alice",
		agents: [{ aiPeer: "hermes_coder", scopedApiKey: "scoped-coder" }],
		activeAgentId: "hermes_coder",
	};

	const originalFetch = globalThis.fetch;

	beforeEach(() => {
		invokeMock.mockReset();
	});

	afterEach(() => {
		globalThis.fetch = originalFetch;
	});

	it("falls back to the peer bootstrap route for health checks", async () => {
		invokeMock.mockRejectedValue(new Error("tauri unavailable"));
		const fetchMock = vi.fn().mockResolvedValue({ ok: true });
		globalThis.fetch = fetchMock as typeof fetch;

		await expect(checkHealth(config)).resolves.toBe(true);

		expect(fetchMock).toHaveBeenCalledWith(
			"https://api.honcho.dev/v3/workspaces/hermes/peers",
			expect.objectContaining({
				method: "POST",
				headers: {
					Authorization: "Bearer scoped-coder",
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name: "hermes_coder" }),
			}),
		);
	});
});
