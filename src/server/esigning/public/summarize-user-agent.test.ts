import { describe, expect, it } from "vitest";
import { summarizeUserAgent } from "./summarize-user-agent";

const WINDOWS_CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const IPHONE_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

describe("summarizeUserAgent", () => {
  it("names a desktop Chrome on Windows", () => {
    expect(summarizeUserAgent(WINDOWS_CHROME)).toBe("Google Chrome on Windows (Desktop)");
  });
  it("names an iPhone's Safari as mobile", () => {
    expect(summarizeUserAgent(IPHONE_SAFARI)).toBe("Safari on iOS (Mobile)");
  });
  it("names Opera before Chrome, because Opera also says Chrome/", () => {
    expect(summarizeUserAgent(WINDOWS_CHROME.replace("Safari/537.36", "OPR/106.0.0.0"))).toMatch(/^Opera on Windows/);
  });
  it("names Chrome on an iPad (CriOS) as a tablet", () => {
    expect(summarizeUserAgent("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1")).toBe(
      "Google Chrome on iOS (Tablet)",
    );
  });
  it("gives null for an empty or missing string", () => {
    expect(summarizeUserAgent("")).toBeNull();
    expect(summarizeUserAgent(null)).toBeNull();
    expect(summarizeUserAgent(undefined)).toBeNull();
  });
});
