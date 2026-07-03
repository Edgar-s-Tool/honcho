import type { HonchoConfig } from "@honcho-ai/sdk";
import {
	defaultOnePasswordAuth,
	isOpSecretRef,
	resolveOpSecret,
	type OnePasswordAuth,
} from "./onepassword";

export type ConnectionMode = "cloud" | "local";

/** One Hermes AI agent with its own Honcho peer-scoped API key. */
export interface AgentProfile {
	aiPeer: string;
	/** Plaintext scoped key (optional when scopedApiKeyRef is set). */
	scopedApiKey: string;
	/** 1Password secret reference for scoped key. */
	scopedApiKeyRef?: string;
	label?: string;
}

export interface ConnectionConfig {
	mode: ConnectionMode;
	baseUrl: string;
	workspaceId: string;
	/** Shared user peer across all agents (Hermes peerName). */
	peerName: string;
	/** Admin/workspace key — used only to mint scoped keys, never for runtime API calls. */
	adminApiKey?: string;
	/** 1Password reference for admin key. */
	adminApiKeyRef?: string;
	/** 1Password account name for DesktopAuth (optional). */
	onePasswordAccount?: string;
	/** Preferred 1Password auth mode when resolving refs. */
	onePasswordAuthMode?: "service_account" | "desktop";
	agents: AgentProfile[];
	activeAgentId: string;
}

function isConnectionMode(value: unknown): value is ConnectionMode {
	return value === "cloud" || value === "local";
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === "string" && value.trim().length > 0;
}

function parseAgentProfile(raw: unknown): AgentProfile | null {
	if (
		!isRecord(raw) ||
		!isNonEmptyString(raw.aiPeer) ||
		typeof raw.scopedApiKey !== "string"
	) {
		return null;
	}

	return {
		aiPeer: raw.aiPeer,
		scopedApiKey: raw.scopedApiKey,
		scopedApiKeyRef:
			typeof raw.scopedApiKeyRef === "string" ? raw.scopedApiKeyRef : undefined,
		label: typeof raw.label === "string" ? raw.label : undefined,
	};
}

export function hasDuplicateAgentIds(agents: AgentProfile[]): boolean {
	const ids = new Set<string>();
	for (const agent of agents) {
		if (ids.has(agent.aiPeer)) return true;
		ids.add(agent.aiPeer);
	}
	return false;
}

export function agentHasScopedCredential(agent: AgentProfile): boolean {
	return Boolean(agent.scopedApiKey.trim() || isOpSecretRef(agent.scopedApiKeyRef));
}

export function configHasScopedCredential(config: ConnectionConfig): boolean {
	return config.agents.some(agentHasScopedCredential);
}

function opAuthForConfig(config: ConnectionConfig): OnePasswordAuth {
	return defaultOnePasswordAuth(
		config,
		config.onePasswordAuthMode ?? "service_account",
	);
}

/** Resolve 1Password refs into an in-memory config (plaintext keys for runtime only). */
export async function materializeConnectionSecrets(
	config: ConnectionConfig,
): Promise<ConnectionConfig> {
	const auth = opAuthForConfig(config);
	let adminApiKey = config.adminApiKey;
	if (isOpSecretRef(config.adminApiKeyRef)) {
		adminApiKey = await resolveOpSecret(config.adminApiKeyRef!, auth);
	}

	const agents = await Promise.all(
		config.agents.map(async (agent) => {
			if (!isOpSecretRef(agent.scopedApiKeyRef)) return agent;
			const scopedApiKey = await resolveOpSecret(agent.scopedApiKeyRef!, auth);
			return { ...agent, scopedApiKey };
		}),
	);

	return { ...config, adminApiKey, agents };
}

/** @deprecated Legacy single-key shape — migrated on load. */
export interface LegacyConnectionConfig {
	mode: ConnectionMode;
	baseUrl: string;
	apiKey: string;
	workspaceId: string;
	peerName: string;
	aiPeer: string;
}

export const CLOUD_DEFAULTS: Pick<ConnectionConfig, "baseUrl" | "workspaceId"> =
	{
		baseUrl: "https://api.honcho.dev",
		workspaceId: "hermes",
	};

export const LOCAL_DEFAULTS: Pick<ConnectionConfig, "baseUrl" | "workspaceId"> =
	{
		baseUrl: "http://localhost:8000",
		workspaceId: "hermes",
	};

export function getActiveAgent(config: ConnectionConfig): AgentProfile {
	const agent = config.agents.find((a) => a.aiPeer === config.activeAgentId);
	if (!agent) {
		if (!config.agents.length) {
			throw new Error(
				"No agent configured. Add at least one AI peer with a scoped key.",
			);
		}
		throw new Error(
			`Active agent "${config.activeAgentId}" is missing from configuration.`,
		);
	}
	return agent;
}

export function toHonchoConfig(config: ConnectionConfig): HonchoConfig {
	const agent = getActiveAgent(config);
	return {
		apiKey: agent.scopedApiKey,
		baseURL: config.baseUrl.replace(/\/$/, ""),
		workspaceId: config.workspaceId,
	};
}

export function connectionLabel(config: ConnectionConfig): string {
	const agent = getActiveAgent(config);
	const mode = config.mode === "cloud" ? "Cloud" : "Local";
	return `${mode} · ${agent.aiPeer}`;
}

export function migrateConnection(raw: unknown): ConnectionConfig | null {
	if (!isRecord(raw)) return null;
	const o = raw;

	if (Array.isArray(o.agents) && isNonEmptyString(o.activeAgentId)) {
		if (
			!isConnectionMode(o.mode) ||
			typeof o.baseUrl !== "string" ||
			typeof o.workspaceId !== "string" ||
			typeof o.peerName !== "string"
		) {
			return null;
		}

		const agents = o.agents.map(parseAgentProfile);
		if (agents.some((agent) => !agent)) {
			return null;
		}

		const parsedAgents = agents as AgentProfile[];
		if (
			!parsedAgents.length ||
			hasDuplicateAgentIds(parsedAgents) ||
			!parsedAgents.some((agent) => agent.aiPeer === o.activeAgentId)
		) {
			return null;
		}

		return {
			mode: o.mode,
			baseUrl: o.baseUrl,
			workspaceId: o.workspaceId,
			peerName: o.peerName,
			adminApiKey:
				typeof o.adminApiKey === "string" ? o.adminApiKey : undefined,
			adminApiKeyRef:
				typeof o.adminApiKeyRef === "string" ? o.adminApiKeyRef : undefined,
			onePasswordAccount:
				typeof o.onePasswordAccount === "string"
					? o.onePasswordAccount
					: undefined,
			onePasswordAuthMode:
				o.onePasswordAuthMode === "desktop" ||
				o.onePasswordAuthMode === "service_account"
					? o.onePasswordAuthMode
					: undefined,
			agents: parsedAgents,
			activeAgentId: o.activeAgentId,
		};
	}

	// Legacy single apiKey format
	if (typeof o.apiKey === "string" && typeof o.baseUrl === "string") {
		const aiPeer = (o.aiPeer as string) || "hermes";
		return {
			mode: isConnectionMode(o.mode) ? o.mode : "cloud",
			baseUrl: o.baseUrl as string,
			workspaceId: (o.workspaceId as string) || "hermes",
			peerName: (o.peerName as string) || "user",
			agents: [{ aiPeer, scopedApiKey: o.apiKey as string }],
			activeAgentId: aiPeer,
		};
	}

	return null;
}

export function createDefaultAgent(aiPeer = "hermes"): AgentProfile {
	return { aiPeer, scopedApiKey: "" };
}
