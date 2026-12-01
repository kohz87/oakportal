// True for a control that belongs to an engagement letter: the services, fees and companies slots (and the pieces of the layouts inside
// them), the per-service controls, and the repeating list of the agreement's companies with its fields.
export function isAgreementTag(tag: string): boolean {
  return /^@?agreement\.(serviceSections|feeTable|entityAppendix|service\.item:)/.test(tag) || tag === "repeat.agreementEntities" || tag.startsWith("agreementEntity.");
}
