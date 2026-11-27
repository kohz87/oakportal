export interface CertificateEventLine {
  at: Date;
  label: string;
  who: string | null;
  ip: string | null;
}

export const CORRECTED_LABEL = "Corrected";

// Folds each run of consecutive draft corrections into one line ("Corrected (9 changes)", at the time of the last one), so a
// long editing session does not fill the certificate's audit trail. Any other event in between starts a new run.
export function collapseCertificateEvents(events: CertificateEventLine[]): CertificateEventLine[] {
  const lines: CertificateEventLine[] = [];
  let run = 0;
  for (const event of events) {
    const last = lines[lines.length - 1];
    if (event.label === CORRECTED_LABEL && last && run > 0) {
      run++;
      lines[lines.length - 1] = { ...event, label: CORRECTED_LABEL + " (" + run + " changes)" };
      continue;
    }
    run = event.label === CORRECTED_LABEL ? 1 : 0;
    lines.push(event);
  }
  return lines;
}
