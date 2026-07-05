/**
 * Mint Honcho peer-scoped JWT keys via POST /v3/keys.
 * Requires an admin or workspace-scoped key with permission to create keys.
 */

export interface CreateScopedKeyParams {
  baseUrl: string;
  adminApiKey: string;
  workspaceId: string;
  peerId: string;
}

export interface CreateScopedKeyResult {
  key: string;
}

export async function createScopedPeerKey(
  params: CreateScopedKeyParams,
): Promise<CreateScopedKeyResult> {
  const base = params.baseUrl.replace(/\/$/, "");
  const url = new URL(`${base}/v3/keys`);
  url.searchParams.set("workspace_id", params.workspaceId);
  url.searchParams.set("peer_id", params.peerId);

  const response = await fetch(url.toString(), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.adminApiKey}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.text();
    if (response.status === 403 || response.status === 401) {
      throw new Error(
        "Admin key cannot mint scoped keys. Use a workspace admin key, or paste a peer-scoped key from app.honcho.dev/api-keys.",
      );
    }
    if (response.status === 404) {
      throw new Error(
        "Key minting unavailable on this server. Paste a peer-scoped key from the Honcho dashboard instead.",
      );
    }
    throw new Error(`Failed to create scoped key (${response.status}): ${body}`);
  }

  const data = (await response.json()) as { key?: string };
  if (!data.key) {
    throw new Error("Key endpoint returned no key");
  }
  return { key: data.key };
}

/** Ensure the AI peer exists before minting a key for it. */
export async function ensurePeerExists(
  baseUrl: string,
  adminApiKey: string,
  workspaceId: string,
  peerId: string,
): Promise<void> {
  const base = baseUrl.replace(/\/$/, "");
  const response = await fetch(`${base}/v3/workspaces/${workspaceId}/peers`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${adminApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: peerId }),
  });
  if (!response.ok && response.status !== 200 && response.status !== 201) {
    const body = await response.text();
    throw new Error(`Could not ensure peer "${peerId}" exists: ${body}`);
  }
}
