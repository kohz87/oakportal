import { describe, expect, it } from "vitest";
import { copyPipelineName } from "./copy-pipeline-name";

describe("copyPipelineName", () => {
  it("adds the copy suffix", () => {
    expect(copyPipelineName("Annual Return Filing")).toBe("Annual Return Filing (copy)");
  });

  it("keeps the whole name within 200 characters", () => {
    expect(copyPipelineName("x".repeat(200))).toHaveLength(200);
    expect(copyPipelineName("x".repeat(200)).endsWith(" (copy)")).toBe(true);
  });
});
