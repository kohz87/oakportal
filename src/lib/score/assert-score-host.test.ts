import { describe, expect, it } from "vitest";
import { assertScoreHost } from "./assert-score-host";

describe("assertScoreHost", () => {
  it("returns the vetted address for this machine on Score's port", async () => {
    expect(await assertScoreHost(new URL("http://127.0.0.1:8740/hooks/a"), {})).toBe("127.0.0.1");
    expect(await assertScoreHost(new URL("https://[::1]:8740/hooks/a"), {})).toBe("::1");
  });

  it("refuses this machine on any other port, unless SCORE_LOCAL_PORTS lists it", async () => {
    await expect(assertScoreHost(new URL("http://127.0.0.1:3100/hooks/a"), {})).rejects.toThrow(/Score's port/);
    await expect(assertScoreHost(new URL("http://localhost:5432/x"), {})).rejects.toThrow(/Score's port/);
    expect(await assertScoreHost(new URL("http://127.0.0.1:9100/x"), { SCORE_LOCAL_PORTS: "9100" })).toBe("127.0.0.1");
  });

  it("refuses link-local and private addresses", async () => {
    await expect(assertScoreHost(new URL("https://169.254.169.254/x"), {})).rejects.toThrow();
    await expect(assertScoreHost(new URL("https://10.0.0.5/x"), {})).rejects.toThrow();
  });
});
