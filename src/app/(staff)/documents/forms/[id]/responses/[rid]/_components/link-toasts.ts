// The messages after a link was saved (id null means it was removed).
export function linkToasts(kind: "company" | "contact", id: string | null, intakeSkipped: boolean): string[] {
  const saved = id === null ? "Link removed" : kind === "company" ? "Company linked" : "Contact linked";
  return intakeSkipped ? [saved, "The intake item was not linked. Link it in Intake."] : [saved];
}
