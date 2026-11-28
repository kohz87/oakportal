import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:fs", () => ({ existsSync: vi.fn() }));
const error = vi.fn();
vi.mock("@/lib/log/logger", () => ({ logger: { error: (...args: unknown[]) => error(...args) } }));

async function load() {
  vi.resetModules();
  return (await import("./report-chrome-missing")).reportChromeMissing;
}

beforeEach(() => {
  error.mockClear();
});

describe("reportChromeMissing", () => {
  it("does nothing when the binary exists", async () => {
    const reportChromeMissing = await load();
    vi.mocked(existsSync).mockReturnValue(true);
    expect(reportChromeMissing("/opt/chrome")).toBe(false);
    expect(error).not.toHaveBeenCalled();
  });

  it("logs the OAK_CHROME hint once when the binary is missing", async () => {
    const reportChromeMissing = await load();
    vi.mocked(existsSync).mockReturnValue(false);
    expect(reportChromeMissing("/nope")).toBe(true);
    expect(reportChromeMissing("/nope")).toBe(true);
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0][0])).toContain("Set OAK_CHROME to a Chrome or Chromium binary");
  });
});
