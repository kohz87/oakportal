import { z } from "zod";
import { findAgreementLayoutProblem } from "@/lib/templates/agreement/find-agreement-layout-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// What of an agreement a block prints: its services with their scope of work, its fee table, or the companies it covers.
export const AGREEMENT_PARTS = ["services", "fees", "companies"] as const;

// What a row of a fee table stands for. "once": it prints as it is; the others print for each company with fees, for each service of that
// company, and for each charge of that service.
export const FEE_ROW_PARTS = ["once", "company", "service", "charge"] as const;

const layoutNodeSchema = z.custom<TiptapNode>((value) => typeof value === "object" && value !== null && typeof (value as { type?: unknown }).type === "string", "A part of the agreement's layout is not valid.");

const feeRowSchema = z.strictObject({ part: z.enum(FEE_ROW_PARTS), row: layoutNodeSchema });

// What one block of an engagement letter prints, filled from the agreement. The block is one piece, layout included, so half of a fee table
// can never be deleted. A layout of null prints the standard one.
export const agreementPrintsSchema = z
  .discriminatedUnion("part", [
    // newPage: every service starts a new page, the first too. Otherwise each one after the first does.
    z.strictObject({ part: z.literal("services"), newPage: z.boolean(), align: z.enum(["left", "center", "right", "justify"]).nullable() }),
    z.strictObject({ part: z.literal("fees"), rows: z.array(feeRowSchema).min(1).max(60).nullable() }),
    z.strictObject({ part: z.literal("companies"), lines: z.array(layoutNodeSchema).min(1).max(60).nullable() }),
  ])
  .superRefine((prints, ctx) => {
    const problem = findAgreementLayoutProblem(prints);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  });

// All of it is one attribute, because the editor gives every block of a kind the same ones.
export const agreementAttrsSchema = z.strictObject({ prints: agreementPrintsSchema });

export type AgreementPart = (typeof AGREEMENT_PARTS)[number];
export type FeeRowPart = (typeof FEE_ROW_PARTS)[number];
export type FeeRow = { part: FeeRowPart; row: TiptapNode };
export type AgreementPrints =
  | { part: "services"; newPage: boolean; align: "left" | "center" | "right" | "justify" | null }
  | { part: "fees"; rows: FeeRow[] | null }
  | { part: "companies"; lines: TiptapNode[] | null };
export type AgreementAttrs = { prints: AgreementPrints };
