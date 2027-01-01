import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from "vitest";
import { openSentrowebSession } from "@/server/screening/sentroweb/open-sentroweb-session";
import { SentrowebError } from "@/server/screening/sentroweb/sentroweb-error";
import type { SentrowebSession, SentrowebTimeouts } from "@/server/screening/sentroweb/types";
import { FAKE_ACCOUNT_ID, FAKE_PASSWORD, FAKE_USERNAME } from "./fake-account";
import type { FakeOptions, FakeSentroweb } from "./fake-sentroweb-types";
import { startFakeSentroweb } from "./start-fake-sentroweb";

interface OpenExtra {
  password?: string;
  timeouts?: Partial<SentrowebTimeouts>;
  requiredCredits?: number;
}

// What the browser tests of the check share. Called inside describe: after each test every browser, site and folder must be gone. The folders are in a temporary folder of its own, so two test files never see each other's.
export function setUpSentrowebTests() {
  const sites: FakeSentroweb[] = [];
  const sessions: SentrowebSession[] = [];
  const pids: number[] = [];

  const start = async (options: Partial<FakeOptions> = {}) => {
    const site = await startFakeSentroweb(options);
    sites.push(site);
    return site;
  };
  const open = async (site: FakeSentroweb, { password = FAKE_PASSWORD, timeouts, requiredCredits }: OpenExtra = {}) => {
    const settings = { baseUrl: site.baseUrl, accountId: FAKE_ACCOUNT_ID, username: FAKE_USERNAME, password, timeouts: { stepMs: 4_000, resultMs: 4_000, ...timeouts } };
    const session = await openSentrowebSession(settings, { requiredCredits, onLaunched: (pid) => pids.push(pid!) });
    sessions.push(session);
    return session;
  };
  const startAndOpen = async (options: Partial<FakeOptions> = {}, extra: OpenExtra = {}) => {
    const site = await start(options);
    return { site, session: await open(site, extra) };
  };
  const failureOf = async (work: Promise<unknown>) => {
    const error = await work.then(() => null, (reason: unknown) => reason);
    expect(error).toBeInstanceOf(SentrowebError);
    return error as SentrowebError;
  };
  const isGone = (pid: number) => {
    try {
      process.kill(pid, 0);
      return false;
    } catch {
      return true;
    }
  };
  const tempFolders = () => readdirSync(tmpdir()).filter((name) => name.startsWith("oakportal-sentroweb-"));
  const isPdf = (pdf: Uint8Array | null) => Buffer.from(pdf ?? []).subarray(0, 4).toString("latin1") === "%PDF";
  /** What was logged meanwhile, line by line. */
  const logOf = async (work: () => Promise<unknown>) => {
    const lines: string[] = [];
    const spy = vi.spyOn(process.stdout, "write").mockImplementation((chunk) => lines.push(String(chunk)) > 0);
    try {
      await work();
    } finally {
      spy.mockRestore();
    }
    return lines.filter((line) => line.includes("Sentroweb"));
  };
  const failedSteps = (lines: string[]) => lines.filter((line) => line.includes("a step failed")).map((line) => JSON.parse(line));
  const expectNothingSent = (site: FakeSentroweb, error: SentrowebError, label = "") => {
    expect(error.code, label).toBe("LAYOUT_CHANGED");
    expect(error.searchSubmitted, label).toBe(false);
    expect(site.count("checkquota"), label).toBe(0);
    expect(site.count("search"), label).toBe(0);
  };

  let ownFolder = "";
  beforeAll(() => {
    ownFolder = mkdtempSync(join(tmpdir(), "zz-sentroweb-test-"));
    vi.stubEnv("TMPDIR", ownFolder);
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    rmSync(ownFolder, { recursive: true, force: true });
  });
  beforeEach(() => {
    sites.length = sessions.length = pids.length = 0;
  });
  afterEach(async () => {
    for (const session of sessions) await session.close();
    for (const site of sites) await site.close();
    // Every browser and every folder is gone, whatever the test did.
    for (const pid of pids) await vi.waitFor(() => expect(isGone(pid)).toBe(true), 5_000);
    expect(tempFolders()).toEqual([]);
  });

  return { start, open, startAndOpen, failureOf, tempFolders, isPdf, logOf, failedSteps, expectNothingSent, pids };
}
