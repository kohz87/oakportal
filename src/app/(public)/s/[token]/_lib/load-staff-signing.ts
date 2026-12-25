import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { consentText } from "@/server/esigning/public/consent-text";
import { loadDraftAnswers } from "@/server/esigning/public/load-draft-answers";
import { loadSavedSpecimen } from "@/server/esigning/public/load-saved-specimen";
import { othersFilledWords } from "@/server/esigning/public/others-filled-words";
import { planAutoSign } from "@/server/esigning/public/plan-auto-sign";
import type { AutoSignView } from "../_components/AutoSignPanel";
import type { LinkContext } from "./load-link-context";

export interface StaffSigning {
  /** The staff signer's saved pictures, offered inside the signature dialog. */
  saved: { signature?: string; initials?: string };
  /** The one-press confirm screen; null shows the ordinary page. */
  auto: AutoSignView | null;
  /** Why the confirm screen that was asked for is not shown: the saved signature could not be read, or others filled in words this signer must see. */
  notice?: "saved-unreadable" | "read-first";
}

const NONE: StaffSigning = { saved: {}, auto: null };

// What a signer who came in through the staff hand-off may use of their saved signature. Nothing for anyone else: a link
// without that session never reads a saved picture. A failed read leaves the ordinary page, and says so when the confirm
// screen was asked for.
export async function loadStaffSigning(link: LinkContext, wantsAuto: boolean): Promise<StaffSigning> {
  const { state, documents } = link.session;
  if (!link.portal || (state !== "consent" && state !== "sign")) return NONE;
  const asked = wantsAuto && link.portal.mode === "auto";
  let read = false;
  try {
    const specimen = await loadSavedSpecimen(link.ctx, link.portal.userId);
    read = specimen.signature !== null;
    const saved = { signature: specimen.signature?.dataUrl, initials: specimen.initials?.dataUrl };
    // The staff page offers this only when a signature is saved, so none here means it could not be read.
    if (!specimen.signature) return asked ? { saved, auto: null, notice: "saved-unreadable" } : { saved, auto: null };
    if (!asked) return { saved, auto: null };
    if (await othersFilledWords(link.ctx, { envelopeId: link.envelopeId, recipientId: link.recipientId, documentIds: documents.map((doc) => doc.id) })) return { saved, auto: null, notice: "read-first" };
    const draft = await loadDraftAnswers(link.ctx, { recipientId: link.recipientId, accessVerified: true, now: link.now });
    const plan = planAutoSign(documents, specimen.initials !== null, draft);
    if (plan.boxCount === 0) return { saved, auto: null };
    return {
      saved,
      auto: {
        documents: plan.documents,
        signatureCount: plan.signatureIds.length,
        initialsCount: plan.initialsIds.length,
        dateCount: plan.dateCount,
        requiredLeft: plan.requiredLeft,
        optionalLeft: plan.optionalLeft,
        consentText: consentText(documents.length),
        signature: specimen.signature.dataUrl,
        initials: plan.initialsIds.length > 0 ? (specimen.initials?.dataUrl ?? draft.initials) : null,
        initialsDrawn: !specimen.initials,
      },
    };
  } catch (err) {
    logUnexpectedError("Could not load the saved signature", err);
    return asked && !read ? { ...NONE, notice: "saved-unreadable" } : NONE;
  }
}
