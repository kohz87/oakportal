import "./load-test-env";
import fc from "fast-check";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { BillingFrequency } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";

const state = vi.hoisted(() => ({ ctx: null as Ctx | null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => state.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {}, push() {} }), usePathname: () => "/", useSearchParams: () => new URLSearchParams(), unstable_rethrow() {} }));

import { FeeLineForm } from "@/app/(staff)/companies/[id]/_components/fee-lines/FeeLineForm";
import { updateFeeLineAction } from "@/app/(staff)/companies/[id]/actions/update-fee-line-action";
import { FeeTemplateForm } from "@/app/(staff)/setup/catalog/_components/FeeTemplateForm";
import { saveFeeTemplateAction } from "@/app/(staff)/setup/catalog/actions/save-fee-template-action";
import { createFeeLine } from "@/server/billing/fee-lines/create-fee-line";
import { listFeeLines } from "@/server/billing/fee-lines/list-fee-lines";
import { listFeeTemplates } from "@/server/billing/fee-templates/list-fee-templates";
import { postedByForm } from "../helpers/posted-by-form";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

let ctx: Ctx;
let clientServiceId: string;
let companyId: string;
let variantId: string;

const sixTiers = { mode: "GRADUATED", unitLabel: "invoice", tiers: ["10", "20", "30", "40", "50", null].map((upTo, index) => ({ upTo, flatAmount: String(index), unitAmount: "1.50" })) };

beforeAll(async () => {
  const ws = await makeWorkspace("fee-edit");
  const role = await makeRole(ws.id, [["billing", "READ"], ["billing", "CREATE"], ["billing", "UPDATE"], ["catalog", "READ"], ["catalog", "UPDATE"], ["catalog", "CREATE"]]);
  const user = await makeUser({ name: "ZZ UX TEST Staff" });
  await makeMembership(user.id, ws.id, role.id);
  state.ctx = ctx = personCtx(user.id, ws.id, role.id);
  variantId = (await makeServiceCatalog(ws.id)).variant.id;
  companyId = (await db.company.create({ data: { workspaceId: ws.id, uen: "202699777K", name: "ZZ UX TEST Fees" } })).id;
  clientServiceId = (
    await db.clientService.create({
      data: { workspaceId: ws.id, companyId, serviceVariantId: variantId, familyName: "ZZ", serviceName: "ZZ UX TEST Service", serviceCadence: "ANNUALLY", startDate: dayKeyToDbDate("2026-01-01"), status: "ACTIVE", billingDisposition: "CONFIGURED" },
    })
  ).id;
});
afterAll(() => deleteTestWorkspace(db, ctx.workspaceId));

// A stored fee as an import can leave it: any currency, cadence, label, place and tiers.
const storedFee = fc
  .record({
    currency: fc.constantFrom("SGD", "USD", "EUR", "MYR"),
    billingFrequency: fc.constantFrom<BillingFrequency>("MONTHLY", "QUARTERLY", "SEMI_ANNUALLY", "ANNUALLY", "ONE_TIME", "CUSTOM"),
    customFrequencyLabel: fc.constantFrom(null, "Every 2 years"),
    displayOrder: fc.integer({ min: 0, max: 9999 }),
    postpaid: fc.boolean(),
    // Six good tiers, none, or a stored table that cannot be read.
    tiers: fc.constantFrom(null, sixTiers, { mode: "VOLUME", unitLabel: "page", tiers: [{ upTo: "5", flatAmount: "1", unitAmount: "1" }] }),
  })
  .map(({ postpaid, tiers, ...rest }) => ({
    ...rest,
    billingTiming: postpaid ? ("POSTPAID" as const) : ("PREPAID" as const),
    postpaidTrigger: postpaid ? "SG_FORM_C_FILED" : null,
    ...(postpaid && tiers ? { tieredPricing: tiers } : {}),
  }));

async function auditOf(id: string) {
  return db.auditLog.findFirstOrThrow({ where: { workspaceId: ctx.workspaceId, resourceId: id }, orderBy: { at: "desc" } });
}

describe("editing only the description of a fee changes nothing else", () => {
  it("of a client's fee line, whatever is stored", async () => {
    await fc.assert(
      fc.asyncProperty(storedFee, async (fee) => {
        const before = await db.clientServiceFeeLine.create({ data: { workspaceId: ctx.workspaceId, clientServiceId, description: "ZZ Fee", amountCents: BigInt(50000), billingStartDate: dayKeyToDbDate("2026-02-01"), ...fee } });
        const line = (await listFeeLines(ctx, clientServiceId)).find((row) => row.id === before.id)!;
        const html = renderToStaticMarkup(createElement(FeeLineForm, { companyId, clientServiceId, line, onDone: () => undefined }));
        expect(html).toContain("Amount (" + fee.currency + ")");
        const posted = postedByForm(html);
        posted.set("description", "ZZ Fee, corrected");
        expect(await updateFeeLineAction(null, posted)).toEqual({ ok: true });
        const after = await db.clientServiceFeeLine.findUniqueOrThrow({ where: { id: before.id } });
        expect(after).toEqual({ ...before, description: "ZZ Fee, corrected", updatedAt: after.updatedAt });
        const kept = { amount: "50000", currency: fee.currency, billingFrequency: fee.billingFrequency };
        expect(await auditOf(before.id)).toMatchObject({ before: kept, after: kept });
        await db.clientServiceFeeLine.delete({ where: { id: before.id } });
      }),
      { numRuns: 40 },
    );
  }, 60_000);

  it("of a default fee in the catalogue, whatever is stored", async () => {
    await fc.assert(
      fc.asyncProperty(storedFee, async (fee) => {
        const before = await db.serviceVariantFeeTemplate.create({ data: { workspaceId: ctx.workspaceId, variantId, description: "ZZ Fee", defaultAmountCents: BigInt(50000), ...fee } });
        const template = (await listFeeTemplates(ctx, variantId)).find((row) => row.id === before.id)!;
        const html = renderToStaticMarkup(createElement(FeeTemplateForm, { variantId, template, onDone: () => undefined }));
        expect(html).toContain("Amount (" + fee.currency + ")");
        const posted = postedByForm(html);
        posted.set("description", "ZZ Fee, corrected");
        expect(await saveFeeTemplateAction(null, posted)).toEqual({ ok: true });
        const after = await db.serviceVariantFeeTemplate.findUniqueOrThrow({ where: { id: before.id } });
        expect(after).toEqual({ ...before, description: "ZZ Fee, corrected", updatedAt: after.updatedAt });
        const kept = { amount: "50000", currency: fee.currency, billingFrequency: fee.billingFrequency };
        expect(await auditOf(before.id)).toMatchObject({ before: kept, after: kept });
        await db.serviceVariantFeeTemplate.delete({ where: { id: before.id } });
      }),
      { numRuns: 40 },
    );
  }, 60_000);
});

describe("what an edit does change", () => {
  it("a new cadence takes the custom label away, and a prepaid fee is not made Custom", async () => {
    const make = (data: object) => db.clientServiceFeeLine.create({ data: { workspaceId: ctx.workspaceId, clientServiceId, description: "ZZ Fee", amountCents: BigInt(100), billingFrequency: "CUSTOM", customFrequencyLabel: "Every 2 years", currency: "USD", ...data } });
    const posted = async (id: string, change: Record<string, string>) => {
      const line = (await listFeeLines(ctx, clientServiceId)).find((row) => row.id === id)!;
      const form = postedByForm(renderToStaticMarkup(createElement(FeeLineForm, { companyId, clientServiceId, line, onDone: () => undefined })));
      for (const [key, value] of Object.entries(change)) form.set(key, value);
      return form;
    };
    const custom = await make({});
    expect(await updateFeeLineAction(null, await posted(custom.id, { billingFrequency: "ANNUALLY" }))).toEqual({ ok: true });
    expect(await db.clientServiceFeeLine.findUniqueOrThrow({ where: { id: custom.id } })).toMatchObject({ billingFrequency: "ANNUALLY", customFrequencyLabel: null, currency: "USD" });
    expect(await updateFeeLineAction(null, await posted(custom.id, { billingFrequency: "CUSTOM" }))).toMatchObject({ ok: false, fieldErrors: { billingFrequency: ["Choose a fixed cadence for prepaid fees"] } });
    await expect(createFeeLine(ctx, { clientServiceId, description: "ZZ New", amount: "1", billingFrequency: "CUSTOM", billingTiming: "PREPAID" })).rejects.toMatchObject({ fieldErrors: { billingFrequency: ["Choose a fixed cadence for prepaid fees"] } });
  });
});
