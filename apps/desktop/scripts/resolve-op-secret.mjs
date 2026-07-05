#!/usr/bin/env node
/**
 * Resolve a 1Password secret reference via @1password/sdk.
 *
 * Usage:
 *   node resolve-op-secret.mjs <op://vault/item/field> [service_account|desktop] [accountName]
 *
 * Auth:
 *   - service_account (default): OP_SERVICE_ACCOUNT_TOKEN env var
 *   - desktop: 1Password desktop app + account name (3rd arg)
 */
import { createClient, DesktopAuth } from "@1password/sdk";

const [reference, authMode = "service_account", accountName] = process.argv.slice(2);

if (!reference?.startsWith("op://")) {
  console.error("First argument must be an op:// secret reference");
  process.exit(1);
}

function authForMode(mode) {
  if (mode === "desktop") {
    if (!accountName) {
      console.error("Desktop auth requires account name as third argument");
      process.exit(1);
    }
    return new DesktopAuth(accountName);
  }
  const token = process.env.OP_SERVICE_ACCOUNT_TOKEN;
  if (!token?.trim()) {
    console.error("OP_SERVICE_ACCOUNT_TOKEN is not set");
    process.exit(1);
  }
  return token;
}

const client = await createClient({
  auth: authForMode(authMode),
  integrationName: "Hermes Desktop",
  integrationVersion: "0.1.0",
});

const secret = await client.secrets.resolve(reference);
process.stdout.write(secret);
