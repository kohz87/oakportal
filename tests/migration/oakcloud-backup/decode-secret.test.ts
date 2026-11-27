import { describe, expect, it } from "vitest";
import { decodeOakcloudSecret } from "@/server/migration-import/oakcloud-backup/decode-oakcloud-secret";

describe("decodeOakcloudSecret", () => {
  it("returns the plain value after the oakcloud-plain prefix", () => {
    expect(decodeOakcloudSecret('oakcloud-plain:{"apiKey":"sk-made-up-0001"}')).toStrictEqual({
      locked: false,
      value: '{"apiKey":"sk-made-up-0001"}',
    });
  });

  it("reports anything else as locked, without guessing", () => {
    expect(decodeOakcloudSecret("3f9a:0b1c:99ee")).toStrictEqual({ locked: true });
    expect(decodeOakcloudSecret("OAKCLOUD-PLAIN:x")).toStrictEqual({ locked: true });
    expect(decodeOakcloudSecret(null)).toStrictEqual({ locked: true });
    expect(decodeOakcloudSecret(42)).toStrictEqual({ locked: true });
  });
});
