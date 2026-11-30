import { beforeEach, describe, expect, it, vi } from "vitest";
import { lookupAll } from "@/server/connectors/lookup-all-addresses";
import { assertScoreHost } from "./assert-score-host";

// The address lookup is mocked: an IP literal answers as itself (as the real one does), localhost as 127.0.0.1, any other name answers from the test.
vi.mock("@/server/connectors/lookup-all-addresses", () => ({ lookupAll: vi.fn(async (name: string) => [name === "localhost" ? "127.0.0.1" : name]) }));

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

  describe("Score on the LAN (SCORE_TRIGGER_ORIGINS)", () => {
    const env = { SCORE_TRIGGER_ORIGINS: "https://10.9.8.7:8741,https://[fd00::5]:8741,https://169.254.169.254:8741,https://127.0.0.1:8741,https://[::ffff:10.9.8.7]:8741" };

    it("allows a private address for a listed https origin only", async () => {
      expect(await assertScoreHost(new URL("https://10.9.8.7:8741/hooks/a"), env)).toBe("10.9.8.7");
      expect(await assertScoreHost(new URL("https://[fd00::5]:8741/hooks/a"), env)).toBe("fd00::5");
      await expect(assertScoreHost(new URL("https://10.9.8.7:9999/hooks/a"), env)).rejects.toThrow();
      await expect(assertScoreHost(new URL("https://10.9.8.7/hooks/a"), env)).rejects.toThrow();
      await expect(assertScoreHost(new URL("https://10.9.8.8:8741/hooks/a"), env)).rejects.toThrow();
      await expect(assertScoreHost(new URL("https://10.9.8.7:8741/hooks/a"), {})).rejects.toThrow();
    });

    it("refuses the same address over http", async () => {
      await expect(assertScoreHost(new URL("http://10.9.8.7:8741/hooks/a"), env)).rejects.toThrow();
    });

    it("still refuses link-local, metadata, loopback and mapped addresses for a listed origin", async () => {
      await expect(assertScoreHost(new URL("https://169.254.169.254:8741/x"), env)).rejects.toThrow();
      await expect(assertScoreHost(new URL("https://127.0.0.1:8741/x"), env)).rejects.toThrow(/Score's port/);
      await expect(assertScoreHost(new URL("https://[::ffff:10.9.8.7]:8741/x"), env)).rejects.toThrow();
    });
  });

  describe("a listed name", () => {
    const env = { SCORE_TRIGGER_ORIGINS: "https://score.lan:8741" };
    const url = new URL("https://score.lan:8741/hooks/a");
    const answer = (...addresses: string[]) => vi.mocked(lookupAll).mockResolvedValueOnce(addresses);
    beforeEach(() => vi.mocked(lookupAll).mockClear());

    it("is allowed when every address is private", async () => {
      answer("10.9.8.7", "fd00::5");
      expect(await assertScoreHost(url, env)).toBe("10.9.8.7");
    });

    it("is refused when any answer is link-local, loopback, mapped or cloud metadata", async () => {
      for (const bad of ["169.254.169.254", "127.0.0.1", "::1", "::ffff:10.9.8.7", "::ffff:a09:807", "fd00:ec2::254", "fd00:ec2:0:0:0:0:0:254", "fe80::1"]) {
        answer("10.9.8.7", bad);
        await expect(assertScoreHost(url, env), bad).rejects.toThrow();
        answer(bad, "10.9.8.7");
        await expect(assertScoreHost(url, env), bad).rejects.toThrow();
      }
    });
  });

  it("refuses the cloud IPv6 metadata address even when its origin is listed", async () => {
    await expect(assertScoreHost(new URL("https://[fd00:ec2::254]:8741/x"), { SCORE_TRIGGER_ORIGINS: "https://[fd00:ec2::254]:8741" })).rejects.toThrow(/metadata/);
  });

  it("refuses link-local and private addresses", async () => {
    await expect(assertScoreHost(new URL("https://169.254.169.254/x"), {})).rejects.toThrow();
    await expect(assertScoreHost(new URL("https://10.0.0.5/x"), {})).rejects.toThrow();
  });
});
