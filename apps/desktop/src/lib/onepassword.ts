export type OnePasswordAuthMode = "service_account" | "desktop";

export interface OnePasswordAuth {
  mode: OnePasswordAuthMode;
  /** Required when mode is desktop — name shown in 1Password app sidebar. */
  accountName?: string;
}

/** True for `op://vault/item/field` references. */
export function isOpSecretRef(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().startsWith("op://");
}

/** Resolve a secret via Tauri → Node `@1password/sdk` script. */
export async function resolveOpSecret(
  reference: string,
  auth: OnePasswordAuth,
): Promise<string> {
  const ref = reference.trim();
  if (!isOpSecretRef(ref)) {
    throw new Error("Invalid 1Password secret reference (expected op://…)");
  }

  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<string>("resolve_onepassword_secret", {
    reference: ref,
    auth,
  });
}

export function defaultOnePasswordAuth(
  config: { onePasswordAccount?: string },
  mode: OnePasswordAuthMode = "service_account",
): OnePasswordAuth {
  if (mode === "desktop" && config.onePasswordAccount) {
    return { mode: "desktop", accountName: config.onePasswordAccount };
  }
  return { mode: "service_account" };
}
