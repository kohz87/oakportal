import { beforeAll, describe, expect, it } from "vitest";
import { idNumberFields } from "../../scripts/migration/migrate/transform/id-number-fields";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";

beforeAll(() => {
  // A test-only key, never used outside tests.
  process.env.ENCRYPTION_KEY = "11".repeat(32);
});

describe("idNumberFields", () => {
  it("normalises like Oakportal so the same person matches", () => {
    const a = idNumberFields("S 8812345 D");
    const b = idNumberFields("s8812345d");
    expect(normalizeIdNumber("S 8812345 D")).toBe("S8812345D");
    expect(a.idNumberHash).toBe(b.idNumberHash);
    expect(a.idNumberPrefix).toBe("S");
    expect(a.idNumberLast4).toBe("345D");
  });

  it("applies NFKC before normalising", () => {
    const fullWidth = [0xff33, 0xff18, 0xff18, 0xff11, 0xff12, 0xff13, 0xff14, 0xff15, 0xff24]
      .map((c) => String.fromCharCode(c))
      .join("");
    expect(idNumberFields(fullWidth).idNumberHash).toBe(idNumberFields("S8812345D").idNumberHash);
  });

  it("never stores the plain value and hides short numbers", () => {
    const f = idNumberFields("S8812345D");
    expect(f.idNumberEncrypted).not.toContain("S8812345D");
    expect(f.idNumberEncrypted?.startsWith("v1:")).toBe(true);
    const short = idNumberFields("AB12");
    expect(short.idNumberPrefix).toBeNull();
    expect(short.idNumberLast4).toBeNull();
    expect(short.idNumberEncrypted).not.toBeNull();
  });

  it("returns all nulls for no number", () => {
    expect(idNumberFields(null)).toEqual({ idNumberEncrypted: null, idNumberPrefix: null, idNumberLast4: null, idNumberHash: null });
    expect(idNumberFields("  - ").idNumberHash).toBeNull();
  });
});
