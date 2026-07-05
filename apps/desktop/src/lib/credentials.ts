import { invoke } from "@tauri-apps/api/core";
import type { ConnectionConfig } from "./connection";
import { getActiveAgent, migrateConnection } from "./connection";

const STORE_KEY = "hermes_connection";

export async function loadConnection(): Promise<ConnectionConfig | null> {
	try {
		const raw = await invoke<unknown>("load_connection");
		return migrateConnection(raw);
	} catch {
		const raw = localStorage.getItem(STORE_KEY);
		return raw ? migrateConnection(JSON.parse(raw)) : null;
	}
}

export async function saveConnection(config: ConnectionConfig): Promise<void> {
	try {
		await invoke("save_connection", { config });
	} catch {
		localStorage.setItem(STORE_KEY, JSON.stringify(config));
	}
}

export async function clearConnection(): Promise<void> {
	try {
		await invoke("clear_connection");
	} catch {
		localStorage.removeItem(STORE_KEY);
	}
}

function authHeaders(apiKey: string): HeadersInit | undefined {
	return apiKey.trim() ? { Authorization: `Bearer ${apiKey}` } : undefined;
}

/** Health check using the active agent's peer-scoped key. */
export async function checkHealth(config: ConnectionConfig): Promise<boolean> {
	const agent = getActiveAgent(config);
	try {
		return await invoke<boolean>("check_peer_health", {
			baseUrl: config.baseUrl,
			apiKey: agent.scopedApiKey,
			workspaceId: config.workspaceId,
			peerId: agent.aiPeer,
		});
	} catch {
		const base = config.baseUrl.replace(/\/$/, "");
		const url = `${base}/v3/workspaces/${config.workspaceId}/peers`;
		const res = await fetch(url, {
			method: "POST",
			headers: {
				...authHeaders(agent.scopedApiKey),
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ name: agent.aiPeer }),
		});
		return res.ok;
	}
}

export async function checkAdminKey(
	baseUrl: string,
	adminApiKey: string,
): Promise<boolean> {
	try {
		return await invoke<boolean>("check_health", {
			baseUrl,
			apiKey: adminApiKey,
		});
	} catch {
		const url = `${baseUrl.replace(/\/$/, "")}/v3/workspaces?size=1`;
		const res = await fetch(url, { headers: authHeaders(adminApiKey) });
		return res.ok;
	}
}
