import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { linkSignMarks } from "@/lib/pdf/link-sign-marks";
import type { CompanySeal } from "@/lib/seal/document-seal";
import { documentSealSchema } from "@/lib/seal/document-seal-schema";
import { hasPermission } from "@/lib/permissions/has-permission";
import { printMarksSchema } from "@/lib/seal/print-marks";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { MAX_LIVE_JSON } from "../live/accept-shown-live";
import { loadLetterhead } from "../load-letterhead";
import { requireSendRights } from "./require-send-rights";
import { letterheadMark } from "./seal/letterhead-mark";
import { sealAbout } from "./seal/seal-about";
import { sealLiveText } from "./seal/seal-live-text";
import { sealSigners } from "./seal/seal-signers";
import { planSigners, type SigningPlan } from "./plan-signers";
import { shownSigners, type ShownSigner } from "./shown-signers";

const inputSchema = z.object({
  companyId: z.string().min(1).max(64),
  // shown: the document as its page shows it (its JSON). A Word file, whose text and places to sign are not known, has the seal it was read with instead (word). ids: marks of the ID
  // numbers it shows a mask of, as they were when it was read (SetupDocument). title, version:
  // the name it will have, and of which version of its template it is.
  documents: z.array(z.object({ id: z.string().min(1).max(64), name: z.string().max(300), title: z.string().max(300), version: z.number().int(), shown: z.string().max(MAX_LIVE_JSON).nullable(), word: documentSealSchema.nullable(), ids: printMarksSchema.shape.ids.default({}) })).min(1).max(100),
});

// seal: of all that this page shows of the company, to go with it when it is sent.
export type SetupSigners = Pick<SigningPlan, "documents" | "problems"> & { seal: CompanySeal; signers: ShownSigner[] };

// Who would sign the documents of one company as the page shows them now, and the seal of both. Nothing is made or kept.
export async function readSetupSigners(ctx: Ctx, input: unknown): Promise<SetupSigners> {
  const { companyId, documents } = parseOrThrow(inputSchema, input);
  await requireSendRights(ctx);
  const seals: CompanySeal["documents"] = {};
  const [hides, letterhead] = await Promise.all([hasPermission(ctx, "contacts", "read").then((may) => !may), loadLetterhead(ctx).then(letterheadMark)]);
  const { signers, ...plan } = await planSigners(ctx, {
    companyId,
    documents: documents.map(({ id, name, title, version, shown, word, ids }) => {
      const about = sealAbout({ title, version, letterhead: shown === null ? undefined : letterhead });
      seals[id] = { ...about, ...word };
      if (shown === null) return { id, name, marks: [], word: true };
      let json: { doc?: unknown; state?: unknown } | null;
      try {
        json = JSON.parse(shown) as typeof json;
      } catch {
        throw new ValidationError("This document is not valid.");
      }
      const live = checkLiveJson({ contentJson: json?.doc, liveState: json?.state });
      seals[id] = { ...about, ...sealLiveText(live, { typedIds: {}, ids, hides }) };
      const html = renderLiveHtml(live);
      return { id, name, html, marks: linkSignMarks(html).marks.map(({ mark }) => mark) };
    }),
  });
  return { ...plan, seal: { documents: seals, signers: sealSigners(signers) }, signers: shownSigners(signers) };
}
