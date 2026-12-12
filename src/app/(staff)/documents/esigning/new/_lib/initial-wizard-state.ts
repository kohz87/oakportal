import { nameFromEmail } from "@/lib/labels/name-from-email";
import { localId } from "./local-id";
import type { WizardState } from "./wizard-types";

// A blank wizard for a new envelope. Defaults: a manual link that opens with the link only and never expires,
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
      access: "link",
      expiryDays: 0,
      remindersOn: false,
      everyDays: 3,
      maxReminders: 5,
      remindBeforeDays: null,
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      saveToSharePoint: false,
    },
    documentIndex: 0,
    page: 1,
    tool: "SIGNATURE",
    activeSignerId: null,
    selectedFieldKey: null,
  };
}
