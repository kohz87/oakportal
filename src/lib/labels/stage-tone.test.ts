import { describe, expect, it } from "vitest";
import { stageTone } from "./stage-tone";

describe("stageTone", () => {
  it("colours each stage", () => {
    expect(stageTone("PROSPECT")).toBe("violet");
    expect(stageTone("ONBOARDING")).toBe("blue");
    expect(stageTone("ACTIVE")).toBe("green");
    expect(stageTone("DORMANT")).toBe("grey");
    expect(stageTone("CEASED")).toBe("grey");
  });
});
