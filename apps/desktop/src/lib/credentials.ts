import { invoke } from "@tauri-apps/api/core";
import type { ConnectionConfig } from "./connection";

const STORE_KEY = "hermes_connection";

export async function loadConnection(): Promise<ConnectionConfig | null> {
	try {
		return await invoke<ConnectionConfig | null>("load_connection");
	} catch {
		const raw = localStorage.getItem(STORE_KEY);
		return raw ? (JSON.parse(raw) as ConnectionConfig) : null;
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

export async function checkHealth(
	baseUrl: string,
	apiKey: string,
): Promise<boolean> {
	try {
		return await invoke<boolean>("check_health", { baseUrl, apiKey });
	} catch {
		const url = `${baseUrl.replace(/\/$/, "")}/v3/workspaces?size=1`;
		const headers = apiKey.trim()
			? { Authorization: `Bearer ${apiKey}` }
			: undefined;
		const res = await fetch(url, {
			headers,
		});
		return res.ok;
	}
}
