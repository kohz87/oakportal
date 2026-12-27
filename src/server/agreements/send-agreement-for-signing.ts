import { z } from "zod";
import { PermissionError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { withSendGuard } from "@/server/esigning/with-send-guard";
import { prepareAgreementEnvelope } from "./prepare-agreement-envelope";
import { agreementRefSchema } from "./schemas";

// letterId: which document goes for signing, where the page asks.
// withoutJoined: who joined the company since the letter was made and is left out of it on purpose, by the names the person was shown.
const sendSchema = agreementRefSchema.extend({ letterId: z.string().max(64).optional(), withoutJoined: z.array(z.string().max(20_000)).max(500).default([]) });

const RIGHTS = [["billing", "read"], ["billing", "update"], ["companies", "read"], ["generation", "read"], ["generation", "update"], ["esigning", "read"], ["esigning", "create"], ["esigning", "update"]] as const;

// Prepares the signing envelope for an agreement: re-renders and finalises the letter, then creates a draft envelope
// with the letter and whoever signs in it pre-filled (plan-letter-signers.ts). The envelope is not sent; the e-signing wizard does
// that. The new envelope's id is stored on the agreement: only that envelope can activate it. Returns the existing
// envelope when one is already out (idempotent). A document made for the agreement in Generate documents can go instead of its own letter (chooseLetter): the envelope is that one's, and it
// doesn't activate the agreement. Needs a signed-in person.
export async function sendAgreementForSigning(ctx: Ctx, input: unknown): Promise<{ envelopeId: string }> {
  const data = parseOrThrow(sendSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Only a signed-in person can send an agreement for signing.");
  // All of them before anything is made or finalised.
  for (const [module, action] of RIGHTS) await requirePermission(ctx, module, action);
  return withSendGuard("agreement-signing:" + data.agreementId, () => prepareAgreementEnvelope(ctx, data));
}
