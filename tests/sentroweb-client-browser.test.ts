import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { openSentrowebSession } from "@/server/screening/sentroweb/open-sentroweb-session";
import { readSentrowebAnswer } from "@/server/screening/sentroweb/read-sentroweb-answer";
import type { SentrowebError } from "@/server/screening/sentroweb/sentroweb-error";
import type { SentrowebSearch } from "@/server/screening/sentroweb/types";
import { FAKE_ACCOUNT_ID, FAKE_PASSWORD, FAKE_USERNAME } from "./helpers/fake-sentroweb/fake-account";
import type { FakeOptions } from "./helpers/fake-sentroweb/fake-sentroweb-types";
import { setUpSentrowebTests } from "./helpers/fake-sentroweb/set-up-sentroweb-tests";
import { COMPANY, DETAILS, MATCH, PERSON } from "./helpers/fake-sentroweb/test-searches";

// The check in a real Chrome against a Sentroweb of our own. Nothing leaves this computer.
describe.skipIf(!existsSync(chromePath()))("The Sentroweb check in Chrome", { timeout: 60_000 }, () => {
  const { start, open, startAndOpen, failureOf, isPdf, logOf, failedSteps, expectNothingSent } = setUpSentrowebTests();

  describe("a search from start to end", () => {
    it("signs in, reads the balance, finds a company clear and brings Sentroweb's report", async () => {
      const { site, session } = await startAndOpen({}, { requiredCredits: 1 });
      expect(session.balance).toBe(372);
      const answer = await session.search(COMPANY);
      expect(answer.titles).toEqual(["Special Interest Entities [0 matches]"]);
      expect(answer.credits).toBe(1);
      expect(isPdf(answer.pdf)).toBe(true);
      expect(readSentrowebAnswer(COMPANY, answer).status).toBe("CLEAR");
      expect(site.searches).toEqual([{ name: COMPANY.name, searchEntity: true, searchIndividual: false, fuzzy: false, country: "", dateOfBirth: "", gender: null }]);
      for (const once of ["authenticate", "checkquota", "search", "download"] as const) expect(site.count(once), once).toBe(1);
      await session.close();
      expect(site.count("logout")).toBe(1);
      await session.close();
      expect(site.count("logout")).toBe(1);
      expect((await failureOf(session.search(COMPANY))).code).toBe("SESSION_EXPIRED");
    });

    it("reads a possible match, and never touches the monitoring, false match, Save or Cancel", async () => {
      const { site, session } = await startAndOpen();
      const answer = await session.search(MATCH);
      expect(answer.titles).toHaveLength(2);
      const reading = readSentrowebAnswer(MATCH, answer);
      expect(reading).toMatchObject({ status: "POSSIBLE_MATCH", matchCount: 3 });
      expect(reading.matches.map((one) => one.category)).toEqual(["PEP", "PEP", "SIP"]);
      expect(isPdf(answer.pdf)).toBe(true);
      await session.close();
      expect(site.count("forbidden-click")).toBe(0);
      expect(site.count("cancel-clicked")).toBe(0);
    });

    it("makes two searches with one sign-in, each on an empty form", async () => {
      const { site, session } = await startAndOpen();
      await session.search(COMPANY);
      const second = await session.search(PERSON);
      expect(second.titles).toHaveLength(2);
      expect(readSentrowebAnswer(PERSON, second).status).toBe("CLEAR");
      expect(site.searches.map((one) => one.name)).toEqual([COMPANY.name, PERSON.name]);
      expect(site.searches[1]).toMatchObject({ searchIndividual: true, searchEntity: false, country: "", dateOfBirth: "" });
      expect(site.count("authenticate")).toBe(1);
    });

    it("signs in once more when Sentroweb signed it out between two searches", async () => {
      const { site, session } = await startAndOpen({ expireSessionOnMainRequest: 2 });
      await session.search(COMPANY);
      expect((await session.search(PERSON)).titles).toHaveLength(2);
      expect(site.count("authenticate")).toBe(2);
      expect(site.searches.map((one) => one.name)).toEqual([COMPANY.name, PERSON.name]);
    });
  });

  describe("country, date of birth, gender and spelling", () => {
    it("sends exactly these and reads the heading for FATF too", async () => {
      const { site, session } = await startAndOpen();
      const search = { ...PERSON, ...DETAILS };
      const answer = await session.search(search);
      expect(site.searches).toHaveLength(1);
      expect(site.searches[0]).toMatchObject({ ...DETAILS, gender: null, fuzzy: false });
      expect(answer.titles).toHaveLength(3);
      expect(answer.titles[0]).toMatch(/^FATF/);
      expect(readSentrowebAnswer(search, answer).status).toBe("CLEAR");
    });

    it("takes the exact country when others contain it, and sends each detail alone", async () => {
      const { site, session } = await startAndOpen();
      await session.search({ ...PERSON, country: "Guinea" });
      await session.search({ ...PERSON, name: "ZZ UX TEST Alpha", country: "Malaysia" });
      await session.search({ ...PERSON, name: "ZZ UX TEST Beta", dateOfBirth: "1975-12-31" });
      expect(site.searches.map((one) => [one.country, one.dateOfBirth])).toEqual([["Guinea", ""], ["Malaysia", ""], ["", "1975-12-31"]]);
    });

    it("a match with a country is still a match", async () => {
      const { session } = await startAndOpen();
      const search = { ...MATCH, country: "Russia" };
      expect(readSentrowebAnswer(search, await session.search(search)).status).toBe("POSSIBLE_MATCH");
    });

    it("sends no details for a company, and leaves blank what is not in the form's own shape", async () => {
      const { site, session } = await startAndOpen();
      await session.search({ ...COMPANY, ...DETAILS, gender: "MALE" });
      await session.search({ ...PERSON, country: "Singaporean", dateOfBirth: "01/01/1980" });
      expect(site.searches[0]).toMatchObject({ country: "", dateOfBirth: "", gender: null, searchEntity: true });
      expect(site.searches[1]).toMatchObject({ country: "", dateOfBirth: "", searchIndividual: true });
    });

    it("ticks Male, Female or neither, with no step failing", async () => {
      const { site, session } = await startAndOpen();
      const lines = await logOf(async () => {
        await session.search({ ...PERSON, ...DETAILS, gender: "MALE" });
        await session.search({ ...PERSON, name: "ZZ UX TEST Beta", gender: "FEMALE" });
        await session.search({ ...PERSON, name: "ZZ UX TEST Gamma" });
      });
      expect(failedSteps(lines)).toEqual([]);
      expect(site.searches.map((one) => one.gender)).toEqual(["MALE", "FEMALE", null]);
    });

    it("ticks Fuzzy Search only when asked, for a company too, and the answer must say the same", async () => {
      const { site, session } = await startAndOpen();
      const plain = await session.search(PERSON);
      const similar = { ...PERSON, name: "ZZ UX TEST Similar", fuzzy: true };
      const fuzzy = await session.search(similar);
      await session.search({ ...COMPANY, fuzzy: true });
      expect(site.searches.map((one) => one.fuzzy)).toEqual([false, true, true]);
      expect(readSentrowebAnswer(PERSON, plain).status).toBe("CLEAR");
      expect(readSentrowebAnswer(similar, fuzzy).status).toBe("CLEAR");
      expect(readSentrowebAnswer({ ...PERSON, fuzzy: true }, plain).errorCode).toBe("RESULT_MISMATCH");
      expect(readSentrowebAnswer({ ...similar, fuzzy: false }, fuzzy).errorCode).toBe("RESULT_MISMATCH");
    });

    it.each([{ echoCountry: "Malaysia" }, { echoCountry: null }, { echoDateOfBirth: "1981-01-01" }, { echoDateOfBirth: null }])("an answer for another search is never clear (%j)", async (echo) => {
      const { session } = await startAndOpen(echo);
      const search = { ...PERSON, ...DETAILS };
      expect(readSentrowebAnswer(search, await session.search(search))).toMatchObject({ status: "ERROR", errorCode: "RESULT_MISMATCH" });
    });
  });

  describe("a form that does not do what it should: nothing is sent", () => {
    it.each<[string, Partial<FakeOptions>, SentrowebSearch, string]>([
      ["the country can't be chosen", { countrySelection: "ignored" }, { ...PERSON, ...DETAILS }, "country"],
      ["it shows another country", { countrySelection: "wrong-option" }, { ...PERSON, ...DETAILS }, "country"],
      ["it rewrites the date of birth", { rewriteDateOfBirth: true }, { ...PERSON, ...DETAILS }, "date-of-birth"],
      ["the date of birth never comes", { omitIndividualFields: "date" }, { ...PERSON, ...DETAILS }, "date-of-birth"],
      ["the wanted gender never comes", { omitIndividualFields: "gender" }, { ...PERSON, ...DETAILS, gender: "FEMALE" }, "boxes"],
      ["a gender stays ticked for a company", { staleGender: "stuck" }, COMPANY, "boxes"],
      ["a gender gets ticked before SEARCH comes on", { enableDelayMs: 700, lateFilterChange: "gender" }, COMPANY, "read-back"],
      ["the country changes before SEARCH comes on", { enableDelayMs: 700, lateFilterChange: "country" }, { ...PERSON, ...DETAILS }, "read-back"],
    ])("%s", async (_, options, search, step) => {
      const { site, session } = await startAndOpen(options, { timeouts: { stepMs: 2_500 } });
      let error!: SentrowebError;
      const lines = await logOf(async () => (error = await failureOf(session.search(search))));
      expectNothingSent(site, error);
      expect(failedSteps(lines)).toMatchObject([{ step, code: "LAYOUT_CHANGED", form: { page: "main", hasCountry: true } }]);
    });

    it("a gender that is not wanted may be missing", async () => {
      const { site, session } = await startAndOpen({ omitIndividualFields: "gender" });
      await session.search({ ...PERSON, ...DETAILS });
      expect(site.searches[0]).toMatchObject({ ...DETAILS, gender: null });
    });

    it("clears a gender that was left ticked, for a company and for a person", async () => {
      const { site, session } = await startAndOpen({ staleGender: "ticked" });
      await session.search({ ...COMPANY, gender: "MALE" });
      await session.search({ ...PERSON, ...DETAILS });
      expect(site.searches.map((one) => one.gender)).toEqual([null, null]);
      expect(site.searches[1]).toMatchObject({ searchIndividual: true, dateOfBirth: "1980-01-01" });
    });

    it("waits for a SEARCH that comes on late", async () => {
      const { site, session } = await startAndOpen({ enableDelayMs: 700 });
      await session.search({ ...PERSON, ...DETAILS, gender: "MALE" });
      expect(site.searches[0]).toMatchObject({ ...DETAILS, gender: "MALE" });
    });

    it("Enter in the list of countries can't send the form", async () => {
      // The name was searched before, so a form sent by Enter would search at once, without a box.
      const { site, session } = await startAndOpen({ dropdownEnterHandler: false, freeRepeats: true });
      await session.search(PERSON);
      const error = await failureOf(session.search({ ...PERSON, country: "Singapore" }));
      expect(error).toMatchObject({ code: "LAYOUT_CHANGED", searchSubmitted: false });
      expect(site.count("checkquota")).toBe(1);
      expect(site.count("search")).toBe(1);
    });

    it("a page that sends itself while a country is chosen counts as sent, and nothing is confirmed", async () => {
      const { site, session } = await startAndOpen({ submitsWhenCountryChosen: true });
      const error = await failureOf(session.search({ ...PERSON, ...DETAILS }));
      expect(error.searchSubmitted).toBe(true);
      expect(site.count("checkquota")).toBeGreaterThanOrEqual(1);
      expect(site.count("search")).toBe(0);
    });
  });

  describe("signing in and the balance", () => {
    it("a refused sign-in is tried once only", async () => {
      const site = await start();
      const error = await failureOf(open(site, { password: "definitely-wrong" }));
      expect(error).toMatchObject({ code: "LOGIN_FAILED", searchSubmitted: false });
      expect(site.count("authenticate")).toBe(1);
      expect(site.count("checkquota") + site.count("search")).toBe(0);
    });

    it("says so when Sentroweb asks for a code", async () => {
      const site = await start({ requireOtp: true });
      expect((await failureOf(open(site))).code).toBe("MFA_OR_CAPTCHA_REQUIRED");
      expect(site.count("authenticate")).toBe(1);
    });

    it.each<[string, Partial<FakeOptions>, number, string]>([
      ["another page after the sign-in", { unexpectedLanding: true }, 1, "LAYOUT_CHANGED"],
      ["too few credits", { balance: 3 }, 4, "INSUFFICIENT_CREDITS"],
      ["a real balance of 0", { balance: 0, initDelayMs: 600 }, 2, "INSUFFICIENT_CREDITS"],
      ["a balance that never becomes real", { initStatus: 500 }, 2, "LAYOUT_CHANGED"],
    ])("ends before any search with %s", async (_, options, requiredCredits, code) => {
      const site = await start(options);
      expect(await failureOf(open(site, { requiredCredits, timeouts: { stepMs: 2_500 } }))).toMatchObject({ code, searchSubmitted: false });
      expect(site.count("checkquota") + site.count("search")).toBe(0);
    });

    it("does not take the balance of 0 that the page shows at first, and just enough is enough", async () => {
      const { session } = await startAndOpen({ balance: 2, initDelayMs: 2_000 }, { requiredCredits: 2 });
      expect(session.balance).toBe(2);
    });

    it("a check that is stopped before it starts opens no browser", async () => {
      const site = await start();
      const settings = { baseUrl: site.baseUrl, accountId: FAKE_ACCOUNT_ID, username: FAKE_USERNAME, password: FAKE_PASSWORD };
      const onLaunched = vi.fn();
      expect((await failureOf(openSentrowebSession(settings, { signal: AbortSignal.abort(), onLaunched }))).code).toBe("TIMEOUT");
      expect(onLaunched).not.toHaveBeenCalled();
    });
  });
});
