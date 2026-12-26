import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { dropOtherYearFees } from "@/lib/live-doc/drop-other-year-fees";
import { joinSentSections } from "@/lib/live-doc/sections/join-sent-sections";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { documentRefSchema } from "../schemas";
import { MAX_LIVE_JSON } from "./accept-shown-live";
import { checkEditedLive } from "./check-edited-live";
import { loadTypedIds } from "./load-typed-ids";
import { openLiveDraft } from "./open-live-draft";
import { readSignedSections, signedSectionsSchema } from "./sections/read-signed-sections";
import { writeLiveDocument } from "./write-live-document";

const inputSchema = documentRefSchema.extend({ revision: z.number().int().min(0), contentJson: z.unknown(), liveState: z.unknown(), sections: signedSectionsSchema.default([]) });

// Saves what a person changed in a live draft: its text, values and sections. The JSON sent is checked against the stored document, the page
// is worked out here from it (no HTML is ever taken), people added to it are read from the records, and who changed which value is written here. An ID number somebody typed is masked
// before it is stored. sections: those that were added since, as the server made them (sections/pick-live-sections.ts). Agents are refused.
export async function saveLiveDocument(ctx: Ctx, input: unknown): Promise<{ revision: number; number: number }> {
  const sent = parseOrThrow(inputSchema, input);
  const { doc, live: before } = await openLiveDraft(ctx, sent.documentId);
  if (doc.revision !== sent.revision) throw new ConflictError("This document was changed by someone else. Reload it and edit again.");
  if (JSON.stringify([sent.contentJson, sent.liveState]).length > MAX_LIVE_JSON) throw new ValidationError("This document is too long to save.");
  const checked = checkLiveJson(sent);
  // The editor blanks these itself; a page that did not must not print one year's fees under another.
  const fees = checked.state.fields["company.directorsFees"];
  if (fees?.value && fees.value === before.state.fields["company.directorsFees"]?.value && dropOtherYearFees(before, checked) !== checked) {
    throw new ValidationError("The directors' fees here are for another financial year. Type the fees for this year, or leave them blank.");
  }
  const pieces = readSignedSections(ctx, doc.id, sent.sections);
  const { live: after, typedIds } = await checkEditedLive(ctx, { before: joinSentSections(before, checked, pieces), checked, companyId: doc.companyId, known: await loadTypedIds(getScopedDb(ctx), doc.id), newId });
  return writeLiveDocument(ctx, { doc, before, after, typedIds, reason: "saved" });
}
