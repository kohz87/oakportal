import { companyFieldLabel } from "./actions/records/company-field-labels";
import { parseCompanySource } from "./actions/records/parse-company-source";
import { companyUpdateConfigSchema, updateRecordsConfigSchema } from "./actions/records/records-config-schemas";
import { companyFromSentence } from "./company-from-sentence";

const RECORDS_AUTO =
  " An empty nationality, address, industry code or registration date is filled in without a person checking, on a contact or company this automation linked. Everything else goes to intake.";
const COMPANY_AUTO = " An empty industry code or registration date is filled in without a person checking. Everything else goes to intake.";

// "What this will do" for the two record steps, one plain sentence per step (the panel adds that nothing is sent to a client).
export function recordStepSentence(actionType: "UPDATE_RECORDS_FROM_RESPONSE" | "PROPOSE_COMPANY_UPDATE", config: unknown): string {
  if (actionType === "UPDATE_RECORDS_FROM_RESPONSE") {
    const parsed = updateRecordsConfigSchema.safeParse(config ?? {});
    const settings = parsed.success ? parsed.data : updateRecordsConfigSchema.parse({});
    const by = settings.contactMatch === "email_or_id" ? "email or ID number" : "email";
    let sentence = "Then link the response to the one contact with the same " + by + " in intake, when exactly one matches.";
    if (settings.proposeNewContact) sentence += " When none matches, propose a new contact for a person to accept.";
    sentence += " " + companyFromSentence(settings.companyFrom);
    return sentence + (settings.autoApply === "fill_blank" ? RECORDS_AUTO : "");
  }
  const parsed = companyUpdateConfigSchema.safeParse(config ?? {});
  const names = parsed.success
    ? parsed.data.fields.filter((row) => parseCompanySource(row.source) !== null).map((row) => companyFieldLabel(row.companyField).toLowerCase())
    : [];
  const list = names.length > 0 ? names.join(", ") : "the company fields chosen";
  const sentence = "Then suggest new values for the company from this signing (" + list + "). A person checks each one in intake.";
  return sentence + (parsed.success && parsed.data.autoApply === "fill_blank" ? COMPANY_AUTO : "");
}
