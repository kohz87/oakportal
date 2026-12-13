import { wizardResumeHref } from "../new/_lib/wizard-resume-href";

// Where a row of the list opens: a draft this person can edit reopens in the wizard where it was left; anything else, a draft
// they can only read included, opens the envelope with a way back to this list. The server decides opensWizard.
export function envelopeHref(
  row: { id: string; opensWizard: boolean },
  listHref: string,
): string {
  if (row.opensWizard) return wizardResumeHref(row.id, listHref);
  return (
    "/documents/esigning/" + row.id + "?back=" + encodeURIComponent(listHref)
  );
}
