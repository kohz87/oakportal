import { releaseRateSlot } from "@/lib/auth/rate-limit/release-rate-slot";
import { takeRateSlot } from "@/lib/auth/rate-limit/take-rate-slot";
import { DRAFT_EMAIL_PER_DRAFT, DRAFT_EMAIL_PER_FORM } from "./draft-email-rate-rules";

// Says whether one more draft-link email is within the per-draft and per-form limits. Each slot is taken under its own
// lock (so parallel requests cannot all pass a limit of three), and the form slot is given back when the draft is full,
// so a refused request adds nothing.
export async function checkDraftEmailRate(draftId: string, formId: string): Promise<boolean> {
  const formSlot = await takeRateSlot("form-draft-mail:f:" + formId, DRAFT_EMAIL_PER_FORM.limit, DRAFT_EMAIL_PER_FORM.windowMs);
  if (!formSlot) return false;
  const draftSlot = await takeRateSlot("form-draft-mail:d:" + draftId, DRAFT_EMAIL_PER_DRAFT.limit, DRAFT_EMAIL_PER_DRAFT.windowMs);
  if (!draftSlot) {
    await releaseRateSlot(formSlot);
    return false;
  }
  return true;
}
