import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { isAllowedAcraDownloadUrl } from "./is-allowed-acra-download-url";

describe("isAllowedAcraDownloadUrl", () => {
  it.each([
    "https://files.data.gov.sg/acra.csv",
    "https://api-open.data.gov.sg/v1/x",
    "https://s3.ap-southeast-1.amazonaws.com/table-downloads-ingest.data.gov.sg/acra.csv?X-Amz-Signature=abc",
  ])("allows %s", (url) => {
    expect(isAllowedAcraDownloadUrl(url)).toBe(true);
  });

  it.each([
    "http://files.data.gov.sg/acra.csv",
    "https://files.data.gov.sg.evil.example/acra.csv",
    "https://evil.example/files.data.gov.sg/acra.csv",
    "https://user:pass@files.data.gov.sg/acra.csv",
    "https://files.data.gov.sg:8443/acra.csv",
    "https://s3.ap-southeast-1.amazonaws.com/other-bucket/acra.csv",
    "https://s3.amazonaws.com/table-downloads-ingest.data.gov.sg/acra.csv",
    "not a url",
    "",
  ])("refuses %s", (url) => {
    expect(isAllowedAcraDownloadUrl(url)).toBe(false);
  });

  // Property: a host that is not data.gov.sg (or the one bucket) is never allowed, whatever the path.
  it("refuses any other host", () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[a-z]{3,12}\.(example|test)$/),
        fc.stringMatching(/^\/[a-z0-9/._-]{0,20}$/),
        (host, path) => {
          expect(isAllowedAcraDownloadUrl("https://" + host + path)).toBe(false);
        },
      ),
    );
  });
});
