import { CompanyStatus } from "@/generated/prisma/client";
import { z } from "zod";
import { COMPANY_ENTITY_TYPES } from "@/lib/companies/map-acra-entity-type";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertNoSensitiveText } from "@/lib/score/assert-no-sensitive-text";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertOwnerIsMember } from "@/server/companies/assert-owner-is-member";
import { buildCompanyProposalFields } from "@/server/companies/build-company-proposal-fields";
import { findCompanyClash } from "@/server/companies/find-company-clash";
import { loadAcraPrefill } from "@/server/companies/load-acra-prefill";
import { mergeCompanyProposal } from "@/server/companies/merge-company-proposal";
import { createCompanySchema, registeredAddressSchema } from "@/server/companies/schemas";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";
import { findPendingNewCompanyProposal } from "@/server/intake/extraction/find-pending-new-company-proposal";

// A whole amount as a number or a digit string. It is stored as a digit string, so the proposal row stays JSON-safe.
const wholeAmount = z.union([z.number().int().nonnegative(), z.string().trim().regex(/^\d{1,19}$/, "Enter a whole number.")]);
const SENSITIVE_MESSAGE = "Remove ID numbers and secrets from this company proposal.";

// Proposes a new company. Nothing is created until a person approves it. The form starts from the local ACRA mirror when the
// UEN is there and the caller may read ACRA data; the agent's own values always win. Officers, shareholders and charges are
// not part of this tool: a person adds them after the company exists.
export const createCompanyProposalTool = defineMcpTool({
  name: "create_company_proposal",
  inputShape: {
    name: z.string().trim().min(1).max(200).optional(),
    uen: z.string().trim().toUpperCase().regex(/^[0-9A-Z]{8,10}$/, "Enter a valid UEN: 8 to 10 letters and numbers with no spaces, for example 202512345A."),
    entityType: z.enum(COMPANY_ENTITY_TYPES).optional(),
    status: z.enum(Object.values(CompanyStatus) as [CompanyStatus, ...CompanyStatus[]]).optional(),
    incorporationDate: z.iso.date().optional(),
    primarySsicCode: z.string().trim().regex(/^\d{5}$/, "Enter the 5-digit SSIC code, for example 62011.").optional(),
    primarySsicDescription: z.string().trim().max(200).optional(),
    financialYearEnd: z.object({ day: z.number().int().min(1).max(31), month: z.number().int().min(1).max(12) }).optional(),
    registeredAddress: registeredAddressSchema.omit({ effectiveFrom: true }).optional(),
    paidUpCapital: z
      .object({ numberOfShares: wholeAmount, totalValueCents: wholeAmount, currency: z.string().trim().length(3).optional() })
      .optional(),
    ownerUserId: z.string().trim().min(1).max(64).optional(),
    reason: z.string().trim().min(1).max(500),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "companies", "create");
    const address = args.registeredAddress;
    const freeText = [args.name, args.primarySsicCode, args.primarySsicDescription, args.reason, address?.block, address?.streetName, address?.level, address?.unit, address?.buildingName];
    for (const text of freeText) if (text) assertNoSensitiveText(text, SENSITIVE_MESSAGE);

    const paid = args.paidUpCapital;
    const prefill = await loadAcraPrefill(ctx, args.uen);
    const merged = mergeCompanyProposal(
      {
        ...args,
        paidUpCapital: paid && { ...paid, numberOfShares: String(paid.numberOfShares), totalValueCents: String(paid.totalValueCents) },
      },
      prefill,
    );
    const name = merged.values.name;
    if (typeof name !== "string" || name === "") throw new ValidationError("Give the company name.");

    // Checks the whole company the way createCompany will, so the applier never meets a value it refuses.
    const fye = args.financialYearEnd;
    parseOrThrow(createCompanySchema, { ...merged.values, financialYearEndDay: fye?.day, financialYearEndMonth: fye?.month });
    await assertOwnerIsMember(ctx, args.ownerUserId);

    const uen = args.uen;
    const clash = await findCompanyClash(ctx, { uen, name });
    if (clash) throw new ConflictError(clash);
    const dedupeKey = "newCompany:" + uen;
    if (await findPendingNewCompanyProposal(ctx, uen)) {
      throw new ConflictError("A proposal for this company is already waiting in the inbox.");
    }
    const ownerName = args.ownerUserId ? ((await loadUserNames(ctx, [args.ownerUserId])).get(args.ownerUserId) ?? null) : null;
    const dataAsOf = prefill?.dataAsOf ?? null;
    const made = await createAgentProposal(ctx, {
      resource: "companies",
      title: ("New company: " + name + " (" + uen + ")").slice(0, 300),
      summary: "Proposed creating company " + name.slice(0, 120),
      companyId: null,
      changes: { op: "createCompany", uen, dedupeKey, acraDataAsOf: dataAsOf },
      fields: buildCompanyProposalFields(merged.values, merged.prefilled, dataAsOf, ownerName),
    });
    return { proposalId: made.proposalId, prefilledFromAcra: merged.prefilled };
  },
});
