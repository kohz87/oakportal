import { describe, expect, it } from "vitest";
import type { SignerFinish } from "@/server/esigning/public/load-signer-finish";
import { finishStamp } from "./finish-stamp";

const base: SignerFinish = { signedAt: new Date("2026-12-12T03:00:00Z"), othersLeft: 1, completedAt: null, phase: "waiting", files: [] };

describe("finishStamp", () => {
  it("changes when the state changes", () => {
    expect(finishStamp("signed", base)).not.toBe(finishStamp("completed", base));
  });

  it("changes when the phase, the count of others, or the number of files changes", () => {
    const stamp = finishStamp("signed", base);
    expect(finishStamp("signed", { ...base, phase: "preparing" })).not.toBe(stamp);
    expect(finishStamp("signed", { ...base, othersLeft: 0 })).not.toBe(stamp);
    expect(finishStamp("signed", { ...base, files: [{ artifactId: "a1", name: "Made-up.pdf", byteSize: 1 }] })).not.toBe(stamp);
  });

  it("is the same for the same finish", () => {
    expect(finishStamp("signed", base)).toBe(finishStamp("signed", { ...base }));
  });
});
