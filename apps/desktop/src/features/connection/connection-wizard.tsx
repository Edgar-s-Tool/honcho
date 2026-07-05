import { Plus, Trash2, Wand2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	CLOUD_DEFAULTS,
	type AgentProfile,
	type ConnectionConfig,
	type ConnectionMode,
	LOCAL_DEFAULTS,
	configHasScopedCredential,
	createDefaultAgent,
	hasDuplicateAgentIds,
	materializeConnectionSecrets,
} from "@/lib/connection";
import { useConnection } from "./connection-context";

const defaultsForMode = (mode: ConnectionMode) =>
	mode === "cloud" ? CLOUD_DEFAULTS : LOCAL_DEFAULTS;

export function ConnectionWizard() {
	const { connect, testConnection, mintScopedKey } = useConnection();
	const [mode, setMode] = useState<ConnectionMode>("cloud");
	const [adminApiKey, setAdminApiKey] = useState("");
	const [adminApiKeyRef, setAdminApiKeyRef] = useState("");
	const [onePasswordAccount, setOnePasswordAccount] = useState("");
	const [onePasswordAuthMode, setOnePasswordAuthMode] = useState<
		"service_account" | "desktop"
	>("desktop");
	const [baseUrl, setBaseUrl] = useState(CLOUD_DEFAULTS.baseUrl);
	const [workspaceId, setWorkspaceId] = useState(CLOUD_DEFAULTS.workspaceId);
	const [peerName, setPeerName] = useState("user");
	const [agents, setAgents] = useState<AgentProfile[]>([
		createDefaultAgent("hermes"),
	]);
	const [activeAgentId, setActiveAgentId] = useState("hermes");
	const [error, setError] = useState<string | null>(null);
	const [testing, setTesting] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [mintingPeer, setMintingPeer] = useState<string | null>(null);

	const buildConfig = (): ConnectionConfig => ({
		mode,
		baseUrl,
		workspaceId,
		peerName,
		adminApiKey: adminApiKey || undefined,
		adminApiKeyRef: adminApiKeyRef || undefined,
		onePasswordAccount: onePasswordAccount || undefined,
		onePasswordAuthMode,
		agents,
		activeAgentId,
	});

	const hasAdminCredential = Boolean(
		adminApiKey.trim() || adminApiKeyRef.trim().startsWith("op://"),
	);

	const handleModeChange = (next: ConnectionMode) => {
		setMode(next);
		const defaults = defaultsForMode(next);
		setBaseUrl(defaults.baseUrl);
		setWorkspaceId(defaults.workspaceId);
		setError(null);
	};

	const updateAgent = (index: number, patch: Partial<AgentProfile>) => {
		setAgents((prev) =>
			prev.map((a, i) => (i === index ? { ...a, ...patch } : a)),
		);
	};

	const addAgent = () => {
		const id = `hermes_${agents.length + 1}`;
		setAgents((prev) => [...prev, createDefaultAgent(id)]);
	};

	const removeAgent = (index: number) => {
		setAgents((prev) => {
			const next = prev.filter((_, i) => i !== index);
			if (next.length && !next.some((a) => a.aiPeer === activeAgentId)) {
				setActiveAgentId(next[0].aiPeer);
			}
			return next;
		});
	};

	const handleMint = async (index: number) => {
		const agent = agents[index];
		if (!hasAdminCredential) {
			setError("Enter an admin key or op:// reference to mint scoped keys.");
			return;
		}
		setMintingPeer(agent.aiPeer);
		setError(null);
		try {
			const resolved = await materializeConnectionSecrets(buildConfig());
			const key = await mintScopedKey({
				adminApiKey: resolved.adminApiKey ?? "",
				aiPeer: agent.aiPeer,
				baseUrl,
				workspaceId,
			});
			updateAgent(index, { scopedApiKey: key, scopedApiKeyRef: undefined });
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to mint scoped key");
		} finally {
			setMintingPeer(null);
		}
	};

	const handleTest = async () => {
		setTesting(true);
		setError(null);
		try {
			const ok = await testConnection(buildConfig());
			if (!ok) setError("Scoped key check failed for the active agent.");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Connection test failed");
		} finally {
			setTesting(false);
		}
	};

	const handleConnect = async () => {
		setSubmitting(true);
		setError(null);
		try {
			await connect(buildConfig());
		} catch (e) {
			setError(e instanceof Error ? e.message : "Failed to connect");
		} finally {
			setSubmitting(false);
		}
	};

	const hasScopedKey = configHasScopedCredential(buildConfig());
	const hasDuplicateIds = hasDuplicateAgentIds(agents);
	const hasBlankAgentIds = agents.some((a) => !a.aiPeer.trim());
	const hasInvalidAgents =
		!agents.length ||
		hasBlankAgentIds ||
		hasDuplicateIds ||
		!agents.some((a) => a.aiPeer === activeAgentId);
	const agentValidationError = hasBlankAgentIds
		? "Each AI agent needs a peer ID."
		: hasDuplicateIds
			? "Each AI agent needs a unique peer ID."
			: null;
	const canConnect =
		!hasInvalidAgents && (mode === "local" ? agents.length > 0 : hasScopedKey);

	return (
		<div className="flex min-h-screen items-center justify-center bg-background p-6">
			<Card className="w-full max-w-2xl">
				<CardHeader>
					<CardTitle className="text-2xl">Hermes Desktop</CardTitle>
					<CardDescription>
						One scoped API key per AI peer — least-privilege access to Honcho
						memory.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-5">
					<Tabs
						value={mode}
						onValueChange={(v) => handleModeChange(v as ConnectionMode)}
					>
						<TabsList className="grid w-full grid-cols-2">
							<TabsTrigger value="cloud">Honcho Cloud</TabsTrigger>
							<TabsTrigger value="local">Self-hosted</TabsTrigger>
						</TabsList>
						<TabsContent value="cloud">
							<p className="text-sm text-muted-foreground">
								Mint keys with an admin key, or paste peer-scoped keys from{" "}
								<a
									href="https://app.honcho.dev/api-keys"
									className="text-primary underline"
								>
									app.honcho.dev/api-keys
								</a>
								.
							</p>
						</TabsContent>
						<TabsContent value="local">
							<p className="text-sm text-muted-foreground">
								Self-hosted: use an admin JWT with{" "}
								<code>AUTH_USE_AUTH=true</code> to mint keys via{" "}
								<code>POST /v3/keys</code>. Local dev without auth can connect
								with empty scoped keys.
							</p>
						</TabsContent>
					</Tabs>

					<div className="grid gap-3 md:grid-cols-2">
						<div className="space-y-2">
							<Label htmlFor="baseUrl">Base URL</Label>
							<Input
								id="baseUrl"
								value={baseUrl}
								onChange={(e) => setBaseUrl(e.target.value)}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="workspace">Workspace</Label>
							<Input
								id="workspace"
								value={workspaceId}
								onChange={(e) => setWorkspaceId(e.target.value)}
							/>
						</div>
					</div>

					<div className="space-y-3 rounded-lg border border-border p-3">
						<Label className="text-base">1Password</Label>
						<p className="text-xs text-muted-foreground">
							Store keys in 1Password and reference them as{" "}
							<code className="rounded bg-muted px-1">op://vault/item/field</code>.
							Uses <code>@1password/sdk</code> via Tauri (service account or
							desktop app).
						</p>
						<div className="grid gap-3 md:grid-cols-2">
							<div className="space-y-2">
								<Label htmlFor="opAuthMode">Auth mode</Label>
								<select
									id="opAuthMode"
									className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
									value={onePasswordAuthMode}
									onChange={(e) =>
										setOnePasswordAuthMode(
											e.target.value as "service_account" | "desktop",
										)
									}
								>
									<option value="desktop">1Password desktop app</option>
									<option value="service_account">Service account token</option>
								</select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="opAccount">Account name (desktop auth)</Label>
								<Input
									id="opAccount"
									value={onePasswordAccount}
									onChange={(e) => setOnePasswordAccount(e.target.value)}
									placeholder="As shown in 1Password sidebar"
								/>
							</div>
						</div>
						<div className="space-y-2">
							<Label htmlFor="adminKeyRef">Admin key reference (op://)</Label>
							<Input
								id="adminKeyRef"
								value={adminApiKeyRef}
								onChange={(e) => setAdminApiKeyRef(e.target.value)}
								placeholder="op://Private/Honcho/admin-key"
							/>
						</div>
					</div>

					<div className="space-y-2">
						<Label htmlFor="adminKey">Admin / workspace key (mint only)</Label>
						<Input
							id="adminKey"
							type="password"
							value={adminApiKey}
							onChange={(e) => setAdminApiKey(e.target.value)}
							placeholder="Or paste plaintext admin key"
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="peerName">User peer (Hermes peerName)</Label>
						<Input
							id="peerName"
							value={peerName}
							onChange={(e) => setPeerName(e.target.value)}
						/>
					</div>

					<div className="space-y-3">
						<div className="flex items-center justify-between">
							<Label>AI agents — one scoped key each</Label>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={addAgent}
							>
								<Plus className="mr-1 h-3 w-3" />
								Add agent
							</Button>
						</div>
						{agents.map((agent, index) => (
							<div
								key={`${agent.aiPeer}-${index}`}
								className="space-y-2 rounded-lg border border-border p-3"
							>
								<div className="flex items-center gap-2">
									<input
										type="radio"
										name="activeAgent"
										checked={activeAgentId === agent.aiPeer}
										onChange={() => setActiveAgentId(agent.aiPeer)}
										className="accent-primary"
									/>
									<Input
										className="flex-1"
										value={agent.aiPeer}
										onChange={(e) => {
											const newId = e.target.value;
											if (activeAgentId === agent.aiPeer)
												setActiveAgentId(newId);
											updateAgent(index, { aiPeer: newId });
										}}
										placeholder="AI peer ID (e.g. hermes)"
									/>
									{agents.length > 1 && (
										<Button
											type="button"
											variant="ghost"
											size="icon"
											onClick={() => removeAgent(index)}
										>
											<Trash2 className="h-4 w-4" />
										</Button>
									)}
								</div>
								<div className="flex gap-2">
									<Input
										className="flex-1"
										value={agent.scopedApiKeyRef ?? ""}
										onChange={(e) =>
											updateAgent(index, {
												scopedApiKeyRef: e.target.value || undefined,
											})
										}
										placeholder="op://vault/item/scoped-key (optional)"
									/>
								</div>
								<div className="flex gap-2">
									<Input
										type="password"
										className="flex-1"
										value={agent.scopedApiKey}
										onChange={(e) =>
											updateAgent(index, { scopedApiKey: e.target.value })
										}
										placeholder="Or paste peer-scoped API key"
									/>
									<Button
										type="button"
										variant="secondary"
										disabled={
											mintingPeer === agent.aiPeer ||
											!hasAdminCredential ||
											!agent.aiPeer.trim() ||
											hasDuplicateIds
										}
										onClick={() => void handleMint(index)}
									>
										<Wand2 className="mr-1 h-3 w-3" />
										{mintingPeer === agent.aiPeer ? "Minting…" : "Mint"}
									</Button>
								</div>
							</div>
						))}
					</div>

					{agentValidationError && (
						<p className="text-sm text-destructive">{agentValidationError}</p>
					)}
					{error && <p className="text-sm text-destructive">{error}</p>}

					<div className="flex gap-2 pt-2">
						<Button
							variant="outline"
							onClick={() => void handleTest()}
							disabled={testing || !canConnect}
						>
							{testing ? "Testing…" : "Test active agent"}
						</Button>
						<Button
							className="flex-1"
							onClick={() => void handleConnect()}
							disabled={submitting || !canConnect}
						>
							{submitting ? "Connecting…" : "Connect"}
						</Button>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
