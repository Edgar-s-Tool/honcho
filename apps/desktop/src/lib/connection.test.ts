import { describe, expect, it } from "vitest";
import {
	agentHasScopedCredential,
	connectionLabel,
	getActiveAgent,
	migrateConnection,
	toHonchoConfig,
} from "./connection";

describe("connection", () => {
	const multiAgent = {
		mode: "cloud" as const,
		baseUrl: "https://api.honcho.dev",
		workspaceId: "hermes",
		peerName: "alice",
		adminApiKey: "admin-key",
		agents: [
			{ aiPeer: "hermes", scopedApiKey: "scoped-hermes" },
			{ aiPeer: "hermes_coder", scopedApiKey: "scoped-coder" },
		],
		activeAgentId: "hermes_coder",
	};

	it("uses active agent scoped key for Honcho client", () => {
		expect(toHonchoConfig(multiAgent)).toEqual({
			apiKey: "scoped-coder",
			baseURL: "https://api.honcho.dev",
			workspaceId: "hermes",
		});
		expect(connectionLabel(multiAgent)).toBe("Cloud · hermes_coder");
		expect(getActiveAgent(multiAgent).aiPeer).toBe("hermes_coder");
	});

	it("migrates legacy single-key config", () => {
		const legacy = {
			mode: "local",
			baseUrl: "http://localhost:8000",
			apiKey: "old-key",
			workspaceId: "hermes",
			peerName: "user",
			aiPeer: "hermes",
		};
		const migrated = migrateConnection(legacy);
		expect(migrated?.agents).toHaveLength(1);
		expect(migrated?.agents[0].scopedApiKey).toBe("old-key");
		expect(migrated?.activeAgentId).toBe("hermes");
	});

	it("rejects invalid multi-agent configs during migration", () => {
		expect(
			migrateConnection({
				...multiAgent,
				agents: [],
			}),
		).toBeNull();

		expect(
			migrateConnection({
				...multiAgent,
				activeAgentId: "missing-agent",
			}),
		).toBeNull();

		expect(
			migrateConnection({
				...multiAgent,
				agents: [
					{ aiPeer: "hermes", scopedApiKey: "scoped-hermes" },
					{ aiPeer: "hermes", scopedApiKey: "scoped-other" },
				],
			}),
		).toBeNull();
	});

	it("throws when the active agent is missing", () => {
		expect(() =>
			getActiveAgent({
				...multiAgent,
				activeAgentId: "missing-agent",
			}),
		).toThrow('Active agent "missing-agent" is missing from configuration.');
	});

	it("accepts 1Password scoped key refs", () => {
		expect(
			agentHasScopedCredential({
				aiPeer: "hermes",
				scopedApiKey: "",
				scopedApiKeyRef: "op://Private/Honcho/hermes",
			}),
		).toBe(true);
	});
});
