import { expect, it, vi } from "vitest";

const made = { status: "GENERATED", missing: ["director.role", "zz.unknown", "zz_bank"], blank: ["signer.phone"], names: { "zz.unknown": "Zz unknown", zz_bank: "Bank to open with" }, message: "", people: "", left: [], joined: [] };
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/app/(staff)/money/agreements/_lib/revalidate-agreement", () => ({ revalidateAgreement: () => undefined }));
vi.mock("@/server/agreements/generate-engagement-letter", () => ({ generateEngagementLetter: async () => made }));
const { generateLetterAction } = await import("./generate-letter-action");

// Regression: the page said "director.role".
it("names what is empty in the letter in words, and a field nobody knows as it was typed", async () => {
  expect(await generateLetterAction(null, new FormData())).toEqual({ ok: true, missing: ["Director role", "“zz.unknown” (not a known field)", "Bank to open with"], notes: ["Left blank: Signer phone."], joined: [] });
});
