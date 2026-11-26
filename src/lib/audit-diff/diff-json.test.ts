import { describe, expect, it } from "vitest";
import { diffJson } from "./diff-json";
import { isSecretKey } from "./is-secret-key";

describe("diffJson", () => {
  it("reports a changed top-level field with both values", () => {
    expect(diffJson({ name: "Kopi Lane" }, { name: "Kopi Lane Holdings" })).toEqual([
      { path: "name", kind: "changed", before: "Kopi Lane", after: "Kopi Lane Holdings", secret: false },
    ]);
  });

  it("reports added and removed fields, and treats a missing snapshot as empty", () => {
    expect(diffJson({ a: 1 }, { b: 2 })).toEqual([
      { path: "a", kind: "removed", before: "1", after: null, secret: false },
      { path: "b", kind: "added", before: null, after: "2", secret: false },
    ]);
    expect(diffJson(null, { status: "ACTIVE" })).toEqual([
      { path: "status", kind: "added", before: null, after: "ACTIVE", secret: false },
    ]);
  });

  it("uses dotted paths for nested objects and bracketed indexes for arrays", () => {
    const rows = diffJson({ address: { postal: "018989" }, tags: ["a", "b"] }, { address: { postal: "049000" }, tags: ["a", "c"] });
    expect(rows.map((r) => r.path)).toEqual(["address.postal", "tags[1]"]);
  });

  it("returns nothing when the snapshots are the same", () => {
    expect(diffJson({ a: { b: [1, 2] } }, { a: { b: [1, 2] } })).toEqual([]);
  });

  it("never shows the value of a secret key, but still reports that it changed", () => {
    const rows = diffJson(
      { password: "old-secret-1", contact: { idNumberHash: "h-1", name: "Mei Ling Tan" } },
      { password: "new-secret-2", contact: { idNumberHash: "h-2", name: "Mei Ling Tan" } },
    );
    expect(rows).toEqual([
      { path: "contact.idNumberHash", kind: "changed", before: "[redacted]", after: "[redacted]", secret: true },
      { path: "password", kind: "changed", before: "[redacted]", after: "[redacted]", secret: true },
    ]);
    expect(JSON.stringify(rows)).not.toMatch(/secret-|h-1|h-2/);
  });

  it("redacts an encrypted value even when it is nested inside a list", () => {
    const rows = diffJson({ items: [{ tokenEncrypted: "aa" }] }, { items: [{ tokenEncrypted: "bb" }] });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ path: "items[0].tokenEncrypted", secret: true, before: "[redacted]" });
  });

  it("shortens very long values", () => {
    const rows = diffJson({ note: "x" }, { note: "y".repeat(400) });
    expect(rows[0]!.after!.length).toBeLessThanOrEqual(301);
  });
});

describe("isSecretKey", () => {
  it("matches the secret-looking names case-insensitively and leaves ordinary names alone", () => {
    expect(isSecretKey("Password")).toBe(true);
    expect(isSecretKey("accessTokenHash")).toBe(true);
    expect(isSecretKey("idNumberEncrypted")).toBe(true);
    expect(isSecretKey("apiKey")).toBe(true);
    expect(isSecretKey("name")).toBe(false);
    expect(isSecretKey("keyPerson")).toBe(false);
    expect(isSecretKey("idNumberMasked")).toBe(true);
    expect(isSecretKey("passportNo")).toBe(true);
  });
});
