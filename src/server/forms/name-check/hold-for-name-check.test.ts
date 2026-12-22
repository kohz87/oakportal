import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

const mocks = vi.hoisted(() => ({
  takeNameCheckSlot: vi.fn(),
  recheckNameChecks: vi.fn(),
  release: vi.fn(),
  checkNameCheckRate: vi.fn(),
}));
vi.mock("./check-name-check-rate", () => ({ checkNameCheckRate: mocks.checkNameCheckRate }));
vi.mock("./take-name-check-slot", () => ({ takeNameCheckSlot: mocks.takeNameCheckSlot }));
vi.mock("./recheck-name-checks", () => ({ recheckNameChecks: mocks.recheckNameChecks }));

import { makeNameCheckProof } from "./make-name-check-proof";
import { holdForNameCheck } from "./hold-for-name-check";
import { nameCheckProofInputName } from "./name-check-proof-input-name";
import type { KeptNameChecks } from "./kept-name-checks-keys";

// The proof is keyed from ENCRYPTION_KEY, so the test sets a fixed key of its own.
process.env.ENCRYPTION_KEY = "cd".repeat(32);

const ctx = {} as Ctx;
const EMPTY: KeptNameChecks = { seen: {}, results: {} };
const NOW = Date.now();

function field(over: Partial<PublicFormField> & { key: string }): PublicFormField {
  return {
    id: "id-" + over.key,
    type: "COMPANY_NAME_CHECK",
    label: over.key,
    helpText: null,
    placeholder: null,
    isRequired: false,
    hideLabel: false,
    isReadOnly: false,
    isIdNumber: false,
    condition: null,
    options: [],
    ...over,
  };
}

function result(name: string, assessment: NameCheckResultValue["assessment"] = "AVAILABLE"): NameCheckResultValue {
  return {
    name,
    available: assessment === "AVAILABLE",
    assessment,
    checkedAt: "2026-12-22T03:00:00.000Z",
    dataAsOf: null,
    records: [],
    reasonCodes: assessment === "UNAVAILABLE" ? ["CHECK_UNAVAILABLE"] : [],
    source: "server",
  };
}

function input(over: Partial<Parameters<typeof holdForNameCheck>[1]> & { fields: PublicFormField[]; answers: Record<string, unknown> }) {
  return {
    formId: "form-1",
    target: { publicId: "pub-made-up-1", ip: "203.0.113.9" },
    hidden: new Set<string>(),
    onlyKeys: null,
    form: new FormData(),
    kept: EMPTY,
    ...over,
  };
}

describe("holdForNameCheck", () => {
  beforeEach(() => {
    mocks.release.mockReset();
    mocks.checkNameCheckRate.mockReset().mockResolvedValue(true);
    mocks.takeNameCheckSlot.mockReset().mockImplementation(() => mocks.release);
    mocks.recheckNameChecks.mockReset().mockImplementation(async (_ctx: Ctx, answers: Record<string, string>, keys: string[]) =>
      Object.fromEntries(keys.map((key) => [key, result(answers[key] ?? "")])));
  });

  it("holds an unseen company name once, keeps its result, and marks the name as seen", async () => {
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST PTE LTD" } }));
    expect(out.hold).toEqual(["company_name"]);
    expect(out.kept.seen).toEqual({ company_name: "ZZUXTEST PTE LTD" });
    expect(out.kept.results.company_name?.assessment).toBe("AVAILABLE");
    expect(mocks.release).toHaveBeenCalledTimes(1);
  });

  it("does not hold a name the draft already shows as seen, and checks nothing", async () => {
    const kept = { seen: { company_name: "ZZUXTEST PTE LTD" }, results: {} };
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST PTE LTD" }, kept }));
    expect(out.hold).toEqual([]);
    expect(mocks.recheckNameChecks).not.toHaveBeenCalled();
  });

  it("checks again when the name has changed since it was seen", async () => {
    const kept = { seen: { company_name: "ZZUXTEST PTE LTD" }, results: {} };
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST HOLDINGS" }, kept }));
    expect(out.hold).toEqual(["company_name"]);
    expect(out.kept.seen.company_name).toBe("ZZUXTEST HOLDINGS");
  });

  it("does not hold a name with a valid proof from the check route, and records it as seen", async () => {
    const form = new FormData();
    form.set(nameCheckProofInputName("company_name"), makeNameCheckProof({ formId: "form-1", fieldKey: "company_name", name: "ZZUXTEST PTE LTD", nowMs: NOW }));
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST PTE LTD" }, form }));
    expect(out.hold).toEqual([]);
    expect(mocks.recheckNameChecks).not.toHaveBeenCalled();
    expect(out.kept.seen).toEqual({ company_name: "ZZUXTEST PTE LTD" });
  });

  it("drops an older name's kept result when a proof passes a new name", async () => {
    const form = new FormData();
    form.set(nameCheckProofInputName("company_name"), makeNameCheckProof({ formId: "form-1", fieldKey: "company_name", name: "ZZUXTEST NEW", nowMs: NOW }));
    const kept = { seen: { company_name: "ZZUXTEST OLD" }, results: { company_name: result("ZZUXTEST OLD") } };
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST NEW" }, form, kept }));
    expect(out.kept).toEqual({ seen: { company_name: "ZZUXTEST NEW" }, results: {} });
  });

  it("checks the name again when the proof does not match the name posted", async () => {
    const form = new FormData();
    form.set(nameCheckProofInputName("company_name"), makeNameCheckProof({ formId: "form-1", fieldKey: "company_name", name: "ZZUXTEST OTHER", nowMs: NOW }));
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST PTE LTD" }, form }));
    expect(out.hold).toEqual(["company_name"]);
    expect(mocks.recheckNameChecks).toHaveBeenCalledTimes(1);
  });

  it("does not check or hold an advisory name", async () => {
    const f = field({ key: "company_name", validation: { nameCheckMode: "advisory" } as PublicFormField["validation"] });
    const out = await holdForNameCheck(ctx, input({ fields: [f], answers: { company_name: "ZZUXTEST PTE LTD" } }));
    expect(out.hold).toEqual([]);
    expect(mocks.recheckNameChecks).not.toHaveBeenCalled();
  });

  it("skips hidden, read-only, blank, one-letter and non-company questions", async () => {
    const fields = [
      field({ key: "hidden_name" }),
      field({ key: "read_only_name", isReadOnly: true }),
      field({ key: "blank_name" }),
      field({ key: "short_name" }),
      field({ key: "email", type: "SHORT_TEXT" }),
    ];
    const out = await holdForNameCheck(ctx, input({
      fields,
      hidden: new Set(["hidden_name"]),
      answers: { hidden_name: "ZZUXTEST", read_only_name: "ZZUXTEST", blank_name: "   ", short_name: "Z", email: "a@b.test" },
    }));
    expect(out.hold).toEqual([]);
    expect(mocks.recheckNameChecks).not.toHaveBeenCalled();
  });

  it("checks only the questions on the page that was posted", async () => {
    const fields = [field({ key: "page_one" }), field({ key: "page_two" })];
    const out = await holdForNameCheck(ctx, input({ fields, onlyKeys: ["page_two"], answers: { page_one: "ZZUXTEST ONE", page_two: "ZZUXTEST TWO" } }));
    expect(out.hold).toEqual(["page_two"]);
  });

  it("does not hold when the lookup is unavailable: the person goes on, and staff see it could not be checked", async () => {
    mocks.recheckNameChecks.mockImplementation(async (_ctx: Ctx, answers: Record<string, string>, keys: string[]) =>
      Object.fromEntries(keys.map((key) => [key, result(answers[key] ?? "", "UNAVAILABLE")])));
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST PTE LTD" } }));
    expect(out.hold).toEqual([]);
    expect(out.kept.seen).toEqual({ company_name: "ZZUXTEST PTE LTD" });
    expect(out.kept.results.company_name?.assessment).toBe("UNAVAILABLE");
  });

  it("does not hold and does not throw when the lookup fails", async () => {
    mocks.recheckNameChecks.mockRejectedValue(new Error("register down"));
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST PTE LTD" } }));
    expect(out.hold).toEqual([]);
    expect(out.kept.results.company_name?.assessment).toBe("UNAVAILABLE");
    expect(mocks.release).toHaveBeenCalledTimes(1);
  });

  it("does not hold when every search place is taken: the person goes on, and staff see it was busy", async () => {
    mocks.takeNameCheckSlot.mockReturnValue(null);
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST PTE LTD" } }));
    expect(out.hold).toEqual([]);
    expect(mocks.recheckNameChecks).not.toHaveBeenCalled();
    expect(out.kept.results.company_name?.reasonCodes).toEqual(["RATE_LIMITED"]);
  });

  it("a second press after the hold passes, with no second search", async () => {
    const fields = [field({ key: "company_name" })];
    const first = await holdForNameCheck(ctx, input({ fields, answers: { company_name: "ZZUXTEST PTE LTD" } }));
    const second = await holdForNameCheck(ctx, input({ fields, answers: { company_name: "ZZUXTEST PTE LTD" }, kept: first.kept }));
    expect(first.hold).toEqual(["company_name"]);
    expect(second.hold).toEqual([]);
    expect(mocks.recheckNameChecks).toHaveBeenCalledTimes(1);
  });

  it("takes the name-check allowance for each name it searches, and none when nothing is pending", async () => {
    const fields = [field({ key: "one" }), field({ key: "two" })];
    const first = await holdForNameCheck(ctx, input({ fields, answers: { one: "ZZUXTEST ONE", two: "ZZUXTEST TWO" } }));
    expect(mocks.checkNameCheckRate.mock.calls).toEqual([["203.0.113.9", "pub-made-up-1"], ["203.0.113.9", "pub-made-up-1"]]);
    mocks.checkNameCheckRate.mockClear();
    await holdForNameCheck(ctx, input({ fields, answers: { one: "ZZUXTEST ONE", two: "ZZUXTEST TWO" }, kept: first.kept }));
    expect(mocks.checkNameCheckRate).not.toHaveBeenCalled();
  });

  it("goes on with no search when the allowance is used up, and keeps that the name was not checked", async () => {
    mocks.checkNameCheckRate.mockResolvedValue(false);
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST PTE LTD" } }));
    expect(out.hold).toEqual([]);
    expect(mocks.recheckNameChecks).not.toHaveBeenCalled();
    expect(mocks.takeNameCheckSlot).not.toHaveBeenCalled();
    expect(out.kept.results.company_name?.reasonCodes).toEqual(["RATE_LIMITED"]);
  });

  it("searches the names that still fit the allowance and lets the others go on", async () => {
    mocks.checkNameCheckRate.mockResolvedValueOnce(true).mockResolvedValue(false);
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "one" }), field({ key: "two" })], answers: { one: "ZZUXTEST ONE", two: "ZZUXTEST TWO" } }));
    expect(out.hold).toEqual(["one"]);
    expect(mocks.recheckNameChecks.mock.calls[0]?.[2]).toEqual(["one"]);
    expect(out.kept.results.two?.reasonCodes).toEqual(["RATE_LIMITED"]);
  });

  it("goes on when the allowance cannot be counted", async () => {
    mocks.checkNameCheckRate.mockRejectedValue(new Error("database down"));
    const out = await holdForNameCheck(ctx, input({ fields: [field({ key: "company_name" })], answers: { company_name: "ZZUXTEST PTE LTD" } }));
    expect(out.hold).toEqual([]);
    expect(out.kept.results.company_name?.assessment).toBe("UNAVAILABLE");
  });
});
