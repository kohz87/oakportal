import { describe, expect, it } from "vitest";
import { isListedScoreOrigin } from "./is-listed-score-origin";
import { parseScoreOrigin } from "./parse-score-origin";
import { scoreTriggerOrigins } from "./score-trigger-origins";

describe("SCORE_TRIGGER_ORIGINS parsing", () => {
  it("keeps exact https origins, normalised", () => {
    expect(parseScoreOrigin("https://10.9.8.7:8741")).toBe("https://10.9.8.7:8741");
    expect(parseScoreOrigin(" https://Score.Example.Test:8741/ ")).toBe("https://score.example.test:8741");
    expect(parseScoreOrigin("https://score.example.test:443")).toBe("https://score.example.test");
    expect(parseScoreOrigin("https://[fd00::5]:8741")).toBe("https://[fd00::5]:8741");
  });

  it("refuses http, paths, queries, user names and other schemes", () => {
    for (const bad of [
      "http://10.9.8.7:8741",
      "https://10.9.8.7:8741/hooks/a",
      "https://10.9.8.7:8741/?x=1",
      "https://10.9.8.7:8741#a",
      "https://user@10.9.8.7:8741",
      "ftp://10.9.8.7",
      "10.9.8.7:8741",
      "https://",
      "https://bad host",
      "",
    ]) {
      expect(parseScoreOrigin(bad), bad).toBeNull();
    }
  });

  it("lists the good entries and skips the bad ones", () => {
    const env = { SCORE_TRIGGER_ORIGINS: "https://10.9.8.7:8741, http://10.9.8.8:8741, https://score.example.test, https://10.9.8.7:8741/x, https://10.9.8.7:8741" };
    expect(scoreTriggerOrigins(env)).toEqual(["https://10.9.8.7:8741", "https://score.example.test"]);
    expect(scoreTriggerOrigins({})).toEqual([]);
  });

  it("matches the exact origin only (port and scheme count)", () => {
    const env = { SCORE_TRIGGER_ORIGINS: "https://10.9.8.7:8741" };
    expect(isListedScoreOrigin(new URL("https://10.9.8.7:8741/hooks/a"), env)).toBe(true);
    expect(isListedScoreOrigin(new URL("https://10.9.8.7:8742/hooks/a"), env)).toBe(false);
    expect(isListedScoreOrigin(new URL("https://10.9.8.7/hooks/a"), env)).toBe(false);
    expect(isListedScoreOrigin(new URL("http://10.9.8.7:8741/hooks/a"), env)).toBe(false);
  });
});
