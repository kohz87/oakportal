import { beforeEach, expect, it, vi } from "vitest";

const saved = vi.hoisted(() => ({ input: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/app/(staff)/money/agreements/_lib/revalidate-agreement", () => ({ revalidateAgreement: () => undefined }));
vi.mock("@/server/agreements/update-agreement-draft", () => ({ updateAgreementDraft: async (_ctx: unknown, input: unknown) => void (saved.input = input) }));
const { updateAgreementDraftAction } = await import("./update-agreement-draft-action");

const post = (more: [string, string][]) => {
  const form = new FormData();
  for (const [key, value] of [["agreementId", "a1"], ["payload", JSON.stringify({ termMonths: 12, representativeOfficerIds: ["o1"], signerOfficerIds: ["contact:gone"] })], ...more] as [string, string][]) form.append(key, value);
  return updateAgreementDraftAction(null, form);
};

beforeEach(() => void (saved.input = null));

it("saves the people the draft has, or those ticked where they are chosen again, also when nobody is", async () => {
  await post([]);
  expect(saved.input).toEqual({ agreementId: "a1", termMonths: 12, representativeOfficerIds: ["o1"], signerOfficerIds: ["contact:gone"] });
  await post([["peopleChosen", "yes"], ["representativeOfficerIds", "o1"], ["signerOfficerIds", "o2"], ["signerOfficerIds", "contact:c7"]]);
  expect(saved.input).toMatchObject({ representativeOfficerIds: ["o1"], signerOfficerIds: ["o2", "contact:c7"] });
  await post([["peopleChosen", "yes"]]);
  expect(saved.input).toMatchObject({ representativeOfficerIds: [], signerOfficerIds: [] });
});
