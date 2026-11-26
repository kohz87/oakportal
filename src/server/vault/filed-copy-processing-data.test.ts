import { describe, expect, it } from "vitest";
import { filedCopyProcessingData } from "./filed-copy-processing-data";

describe("filedCopyProcessingData", () => {
  it("marks the copy as done, from the API, with the stored file hash", () => {
    expect(filedCopyProcessingData("w1", "d1", "abc123")).toEqual({
      workspaceId: "w1",
      documentId: "d1",
      fileHash: "abc123",
      pipelineStatus: "EXTRACTION_DONE",
      uploadSource: "API",
    });
  });
  it("allows an unknown hash", () => {
    expect(filedCopyProcessingData("w1", "d1", null).fileHash).toBeNull();
  });
});
