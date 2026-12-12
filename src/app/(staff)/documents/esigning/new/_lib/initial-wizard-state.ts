import { nameFromEmail } from "@/lib/labels/name-from-email";
import { localId } from "./local-id";
import type { WizardState } from "./wizard-types";

// A blank wizard for a new envelope. Defaults follow the mockup: links with a one-time code, expiry in 14 days,
// no reminders, and every completion option on.
export function initialWizardState(companyId: string | null, companyName: string | null, alwaysCc: readonly string[] = []): WizardState {
  return {
    envelopeId: null,
    title: "",
    companyId,
    companyName,
    step: 1,
    documents: [],
    signers: [],
    copyTo: alwaysCc.map((email) => ({ id: localId(), name: nameFromEmail(email), email })),
    order: "Parallel",
    fields: [],
    delivery: {
      method: "link",
      subject: "",
      message: "",
      access: "code",
      expiryDays: 14,
      remindersOn: false,
      everyDays: 3,
      maxReminders: 5,
      remindBeforeExpiry: true,
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      attachCertificate: true,
      saveToSharePoint: false,
    },
    documentIndex: 0,
    page: 1,
    tool: "SIGNATURE",
    activeSignerId: null,
    selectedFieldKey: null,
  };
}
