import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { linkSignMarks } from "@/lib/pdf/link-sign-marks";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { MAX_LIVE_JSON } from "../live/accept-shown-live";
import { planSigners, type PlannedSigner, type SigningPlan } from "./plan-signers";

const inputSchema = z.object({
  companyId: z.string().min(1).max(64),
  // shown: the document as its page shows it (its JSON); null for a Word file, whose places to sign are not known.
  documents: z.array(z.object({ id: z.string().min(1).max(64), name: z.string().max(300), shown: z.string().max(MAX_LIVE_JSON).nullable() })).min(1).max(100),
});

export type SetupSigners = Pick<SigningPlan, "documents" | "problems"> & { signers: Pick<PlannedSigner, "key" | "name" | "role" | "email" | "documentIds">[] };

// Who would sign the documents of one company as the page shows them now. Nothing is made or kept.
export async function readSetupSigners(ctx: Ctx, input: unknown): Promise<SetupSigners> {
  const { companyId, documents } = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "companies", "read");
  await requirePermission(ctx, "generation", "create");
  await requirePermission(ctx, "esigning", "create");
  const { signers, ...plan } = await planSigners(ctx, {
    companyId,
    documents: documents.map(({ id, name, shown }) => {
      if (shown === null) return { id, name, marks: [], word: true };
      let json: { doc?: unknown; state?: unknown } | null;
      try {
        json = JSON.parse(shown) as typeof json;
      } catch {
        throw new ValidationError("This document is not valid.");
      }
      return { id, name, marks: linkSignMarks(renderLiveHtml(checkLiveJson({ contentJson: json?.doc, liveState: json?.state }))).marks.map(({ mark }) => mark) };
    }),
  });
  return { ...plan, signers: signers.map(({ key, name, role, email, documentIds }) => ({ key, name, role, email, documentIds })) };
}
