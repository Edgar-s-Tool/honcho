import { describe, expect, it } from "vitest";
import { isOpSecretRef } from "./onepassword";

describe("onepassword", () => {
  it("detects op:// secret references", () => {
    expect(isOpSecretRef("op://Private/Honcho/admin")).toBe(true);
    expect(isOpSecretRef(" honcho_key ")).toBe(false);
    expect(isOpSecretRef(undefined)).toBe(false);
  });
});
