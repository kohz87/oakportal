import { describe, expect, it } from "vitest";
import { acraSyncErrorText } from "./acra-sync-error-text";

// Regression: a presigned download link or the API key must never reach lastError or the log.
describe("acraSyncErrorText", () => {
  it("replaces a URL in the message", () => {
    const err = new Error("fetch failed for https://s3.ap-southeast-1.amazonaws.com/table-downloads-ingest.data.gov.sg/a.csv?X-Amz-Signature=secret");
    const text = acraSyncErrorText(err, null);
    expect(text).toBe("fetch failed for [link]");
    expect(text).not.toContain("Signature");
  });

  it("replaces the API key when it appears in the message", () => {
    expect(acraSyncErrorText(new Error("bad key ZZ-KEY-123"), "ZZ-KEY-123")).toBe("bad key [key]");
  });

  it("keeps a plain message and cuts a long one to 500 characters", () => {
    expect(acraSyncErrorText(new Error("dataset d_x download returned 503"), null)).toBe("dataset d_x download returned 503");
    expect(acraSyncErrorText(new Error("x".repeat(900)), null)).toHaveLength(500);
  });

  it("reads the cause of a wrapped failure, which holds the technical detail", () => {
    const err = new Error("One of the datasets could not be downloaded.", { cause: new Error("dataset d_x CSV download returned 503") });
    expect(acraSyncErrorText(err, null)).toBe("dataset d_x CSV download returned 503");
  });

  it("gives a fixed text for an empty message", () => {
    expect(acraSyncErrorText(new Error("   "), null)).toBe("unknown error");
  });
});
