#!/usr/bin/env node
/**
 * Resolve Honcho keys from 1Password and run a Cloud health check.
 *
 * Env:
 *   OP_SERVICE_ACCOUNT_TOKEN — service account token
 *   HONCHO_OP_ADMIN_REF — op:// ref for admin/workspace key (mint only)
 *   HONCHO_OP_SCOPED_REF — op:// ref for active agent scoped key
 *   HONCHO_BASE_URL — default https://api.honcho.dev
 *   HONCHO_WORKSPACE_ID — default hermes
 *   HONCHO_AI_PEER — default hermes
 */
import { createClient } from "@1password/sdk";

const baseUrl = (process.env.HONCHO_BASE_URL ?? "https://api.honcho.dev").replace(/\/$/, "");
const workspaceId = process.env.HONCHO_WORKSPACE_ID ?? "hermes";
const aiPeer = process.env.HONCHO_AI_PEER ?? "hermes";
const scopedRef = process.env.HONCHO_OP_SCOPED_REF;
const adminRef = process.env.HONCHO_OP_ADMIN_REF;

if (!process.env.OP_SERVICE_ACCOUNT_TOKEN) {
  console.error("Set OP_SERVICE_ACCOUNT_TOKEN");
  process.exit(1);
}
if (!scopedRef?.startsWith("op://")) {
  console.error("Set HONCHO_OP_SCOPED_REF=op://vault/item/field");
  process.exit(1);
}

const client = await createClient({
  auth: process.env.OP_SERVICE_ACCOUNT_TOKEN,
  integrationName: "Hermes Desktop",
  integrationVersion: "0.1.0",
});

const scopedKey = await client.secrets.resolve(scopedRef);
console.log(`Resolved scoped key for ${aiPeer} (${scopedRef.length} char ref)`);

const peerUrl = `${baseUrl}/v3/workspaces/${workspaceId}/peers/${aiPeer}`;
const res = await fetch(peerUrl, {
  headers: { Authorization: `Bearer ${scopedKey}` },
});
console.log(`Health check GET ${peerUrl} → ${res.status} ${res.ok ? "OK" : "FAIL"}`);

if (!res.ok) {
  process.exit(1);
}

if (adminRef?.startsWith("op://")) {
  await client.secrets.resolve(adminRef);
  console.log(`Admin ref resolved: ${adminRef} (mint via app UI)`);
}

console.log("Cloud connection test passed.");
