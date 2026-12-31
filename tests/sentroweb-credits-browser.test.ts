import { existsSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { Page } from "puppeteer-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { sleepMs } from "@/server/acra/sync/sleep-ms";
import { readSentrowebAnswer } from "@/server/screening/sentroweb/read-sentroweb-answer";
import { FORM } from "@/server/screening/sentroweb/selectors";
import type { SentrowebSearch, SentrowebTimeouts } from "@/server/screening/sentroweb/types";
import { FAKE_ACCOUNT_ID, FAKE_PASSWORD, FAKE_USERNAME } from "./helpers/fake-sentroweb/fake-account";
import type { FakeOptions } from "./helpers/fake-sentroweb/fake-sentroweb-types";
import { setUpSentrowebTests } from "./helpers/fake-sentroweb/set-up-sentroweb-tests";
import { COMPANY, DETAILS, MATCH } from "./helpers/fake-sentroweb/test-searches";

// The check in a real Chrome against a Sentroweb of our own. Nothing leaves this computer.
describe.skipIf(!existsSync(chromePath()))("The credits and the privacy of a Sentroweb check in Chrome", { timeout: 60_000 }, () => {
  const { start, open, startAndOpen, failureOf, tempFolders, isPdf, logOf, failedSteps, expectNothingSent, pids } = setUpSentrowebTests();

  describe("credits", () => {
    it("cancels a search that costs more than 1 credit", async () => {
      const { site, session } = await startAndOpen({ modalCost: 2 });
      expect(await failureOf(session.search(COMPANY))).toMatchObject({ code: "UNEXPECTED_CREDIT_COST", searchSubmitted: false });
      await vi.waitFor(() => expect(site.count("cancel-clicked")).toBe(1));
      expect(site.count("search")).toBe(0);
    });

    it("a name that was searched before is free, without a box", async () => {
      const { site, session } = await startAndOpen({ freeRepeats: true });
      expect((await session.search(COMPANY)).credits).toBe(1);
      const again = await session.search(COMPANY);
      expect(again.credits).toBe(0);
      expect(isPdf(again.pdf)).toBe(true);
      expect(readSentrowebAnswer(COMPANY, again).status).toBe("CLEAR");
      expect(site.count("checkquota")).toBe(2);
      expect(site.count("search")).toBe(2);
      expect(site.count("cancel-clicked")).toBe(0);
    });

    it("a free search that fails costs 0 and counts as sent", async () => {
      const { site, session } = await startAndOpen({ freeRepeats: true, failRepeatSearches: true });
      await session.search(COMPANY);
      expect(await failureOf(session.search(COMPANY))).toMatchObject({ code: "RESULT_MISMATCH", searchSubmitted: true, credits: 0 });
      expect(site.count("search")).toBe(2);
    });

    it("a cost answer that is not exactly free counts as sent when the page searched by itself, at a cost nobody knows", async () => {
      const { site, session } = await startAndOpen({ freeRepeats: true, repeatQuotaUniqueNames: ["unexpected"] }, { timeouts: { stepMs: 2_500 } });
      await session.search(COMPANY);
      const error = await failureOf(session.search(COMPANY));
      expect(error).toMatchObject({ code: "LAYOUT_CHANGED", searchSubmitted: true });
      expect(error.credits).toBeUndefined();
      expect(site.count("search")).toBe(2);
    });

    it("a stop while it waits for the box, after the page searched by itself, counts as sent", async () => {
      const { site, session } = await startAndOpen({ freeRepeats: true, repeatQuotaUniqueNames: ["unexpected"] }, { timeouts: { stepMs: 30_000 } });
      await session.search(COMPANY);
      const stop = new AbortController();
      const failed = failureOf(session.search(COMPANY, { signal: stop.signal }));
      await vi.waitFor(() => expect(site.count("search")).toBe(2), { timeout: 20_000 });
      stop.abort();
      expect(await failed).toMatchObject({ code: "TIMEOUT", searchSubmitted: true });
    });

    it("a cost answer that comes too late starts no search", async () => {
      const { site, session } = await startAndOpen({ freeRepeats: true, repeatQuotaDelayMs: 4_000 }, { timeouts: { stepMs: 2_000 } });
      await session.search(COMPANY);
      expect(await failureOf(session.search(COMPANY))).toMatchObject({ code: "LAYOUT_CHANGED", searchSubmitted: true });
      await sleepMs(4_500);
      expect(site.count("search")).toBe(1);
    });

    it("a search that costs credits but shows no box is not sent", async () => {
      const { site, session } = await startAndOpen({ suppressModal: true }, { timeouts: { stepMs: 2_500 } });
      expect(await failureOf(session.search(COMPANY))).toMatchObject({ code: "LAYOUT_CHANGED", searchSubmitted: false });
      expect(site.count("search")).toBe(0);
    });
  });

  describe("the press on SEARCH itself fails", () => {
    const press = Page.prototype.click;
    afterEach(() => {
      Page.prototype.click = press;
    });
    /** The press on SEARCH fails: with or without reaching the page, or after what `instead` does. */
    const failPress = (instead: (reallyPress: () => Promise<void>) => Promise<unknown>) => {
      Page.prototype.click = async function (this: Page, selector, options) {
        if (selector !== FORM.submit) return press.call(this, selector, options);
        await instead(() => press.call(this, selector, options));
        throw new Error("made-up fault");
      };
    };

    it("counts as sent when the page got it and the search is free", async () => {
      const { site, session } = await startAndOpen({ freeRepeats: true });
      await session.search(COMPANY);
      failPress((reallyPress) => reallyPress());
      const error = await failureOf(session.search(COMPANY));
      expect(error.searchSubmitted).toBe(true);
      expect(error.credits).toBeUndefined();
      expect(site.count("search")).toBeGreaterThanOrEqual(1);
    });

    it("counts as sent while the cost is not answered, and the late answer starts nothing", async () => {
      const { site, session } = await startAndOpen({ freeRepeats: true, repeatQuotaDelayMs: 3_000 });
      await session.search(COMPANY);
      failPress((reallyPress) => reallyPress());
      expect((await failureOf(session.search(COMPANY))).searchSubmitted).toBe(true);
      await sleepMs(4_500);
      expect(site.count("search")).toBe(1);
    });

    it("counts as sent when the browser died: that nothing was seen proves nothing", async () => {
      const { session } = await startAndOpen({ freeRepeats: true });
      await session.search(COMPANY);
      failPress(async (reallyPress) => {
        const pressed = reallyPress().catch(() => undefined);
        process.kill(pids[0]!, "SIGKILL");
        await pressed;
      });
      const error = await failureOf(session.search(COMPANY));
      expect(error.searchSubmitted).toBe(true);
      expect(error.credits).toBeUndefined();
    });

    it("is not sent when the press never reached the page", async () => {
      const { site, session } = await startAndOpen();
      failPress(async () => undefined);
      expectNothingSent(site, await failureOf(session.search(COMPANY)));
    });

    it("is not sent when only the box opened", async () => {
      const { site, session } = await startAndOpen();
      failPress(async (reallyPress) => {
        await reallyPress();
        await sleepMs(1_000);
      });
      expect((await failureOf(session.search(COMPANY))).searchSubmitted).toBe(false);
      expect(site.count("search")).toBe(0);
    });
  });

  describe("after the search is sent, it is never sent again", () => {
    it.each<[string, Partial<FakeOptions>, Partial<SentrowebTimeouts>, string]>([
      ["the search fails", { searchStatus: 500 }, {}, "RESULT_MISMATCH"],
      ["Sentroweb signed it out", { searchStatus: 401 }, {}, "SESSION_EXPIRED"],
      ["the result has no headings", { omitResultTitles: true }, { stepMs: 1_500 }, "LAYOUT_CHANGED"],
      ["the answer takes too long", { searchDelayMs: 6_000 }, { resultMs: 1_500 }, "TIMEOUT"],
    ])("%s", async (_, options, timeouts, code) => {
      const { site, session } = await startAndOpen(options, { timeouts });
      const error = await failureOf(session.search(COMPANY));
      expect(error).toMatchObject({ code, searchSubmitted: true });
      expect(error.credits).toBeUndefined();
      expect(site.count("search")).toBe(1);
    });

    it("a stop ends the wait", async () => {
      const { site, session } = await startAndOpen({ searchDelayMs: 6_000 }, { timeouts: { resultMs: 30_000 } });
      const stop = new AbortController();
      const failed = failureOf(session.search(COMPANY, { signal: stop.signal }));
      await vi.waitFor(() => expect(site.count("search")).toBe(1), { timeout: 20_000 });
      stop.abort();
      expect(await failed).toMatchObject({ code: "TIMEOUT", searchSubmitted: true });
      expect(site.count("search")).toBe(1);
    });

    it("a stop during the report still gives the match that was read", async () => {
      const { site, session } = await startAndOpen({ pdfDelayMs: 8_000 }, { timeouts: { stepMs: 30_000, resultMs: 30_000 } });
      const stop = new AbortController();
      const search: SentrowebSearch = { ...COMPANY, name: "ZZ UX TEST Match Pte. Ltd." };
      const searching = session.search(search, { signal: stop.signal });
      await vi.waitFor(() => expect(site.count("download")).toBe(1), { timeout: 20_000 });
      stop.abort();
      const answer = await searching;
      expect(answer.pdf).toBeNull();
      expect(readSentrowebAnswer(search, answer)).toMatchObject({ status: "POSSIBLE_MATCH", matchCount: 1 });
    });

    it("a report that can't be had leaves the result", async () => {
      const { session } = await startAndOpen({ pdfStatus: 500 }, { timeouts: { stepMs: 2_500 } });
      const answer = await session.search(COMPANY);
      expect(answer.pdf).toBeNull();
      expect(readSentrowebAnswer(COMPANY, answer).status).toBe("CLEAR");
    });
  });

  describe("what stays private", () => {
    it("logs no sign-in, name, balance or date, also when a sign-in is refused", async () => {
      const lines = await logOf(async () => {
        const { session } = await startAndOpen({ expireSessionOnMainRequest: 2 });
        await session.search(COMPANY);
        await session.search({ ...MATCH, ...DETAILS });
        await session.close();
        await failureOf(open(await start(), { password: "wrong-Pass-123" }));
      });
      expect(lines.length).toBeGreaterThan(0);
      for (const secret of [FAKE_PASSWORD, FAKE_ACCOUNT_ID, FAKE_USERNAME, "wrong-Pass-123", "ZZ UX TEST", "Balance", "372", "1980"]) expect(lines.join("")).not.toContain(secret);
    });

    it("logs only the build of the form when a step fails", async () => {
      const lines = await logOf(async () => {
        const { session } = await startAndOpen({ suppressModal: true, diagnosticFetchPath: `/diagnostics/${FAKE_ACCOUNT_ID}/${FAKE_USERNAME}` }, { timeouts: { stepMs: 2_500 } });
        await failureOf(session.search(COMPANY));
      });
      for (const secret of [FAKE_ACCOUNT_ID, FAKE_USERNAME, FAKE_PASSWORD, "ZZ UX TEST", "diagnostics", "ACCT", "sentroweb-service"]) expect(lines.join("")).not.toContain(secret);
      const [failed] = failedSteps(lines);
      expect(failed).toMatchObject({ step: "cost", code: "LAYOUT_CHANGED", form: { page: "main" }, cost: { status: 200, deducts: true, newNames: 1 } });
      expect(failed.recentCalls.some((call: string) => call.includes("other"))).toBe(true);
      for (const call of failed.recentCalls) expect(call).toMatch(/^(GET|POST) (authenticate|initializeApp|checkQuota|search|other) \d{3}$/);
    });

    it("keeps no file with the account in its name, and removes its folder", async () => {
      const { session } = await startAndOpen();
      await session.search(COMPANY);
      const folders = tempFolders();
      expect(folders).toHaveLength(1);
      expect(readdirSync(tmpdir() + "/" + folders[0]).join()).not.toContain(FAKE_ACCOUNT_ID);
      await session.close();
      expect(tempFolders()).toEqual([]);
    });

    it("gives the browser none of the server's settings", async () => {
      vi.stubEnv("ZZ_SECRET", "zz-secret-value");
      await startAndOpen();
      const given = readFileSync(`/proc/${pids[0]}/environ`, "latin1");
      expect(given).toContain("PATH=");
      expect(given).not.toContain("zz-secret-value");
      expect(given).not.toContain("DATABASE_URL");
    });
  });
});
