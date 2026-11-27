export interface CertificateEventLine {
  at: Date;
  label: string;
  who: string | null;
  ip: string | null;
  // True when staff did it (reminder, resend, email fix, unlock, draft edit): who is then the signer it was done to, and ip is the staff member's.
  staff?: boolean;
  // True when the event was done to the named signer by the system (automatic reminder): reads "to <signer>" with no staff IP.
  to?: boolean;
  // True for a plain draft correction, the only kind that folds into a run.
  correction?: boolean;
  // Set on a folded run: the time of the last change (at is the first).
  until?: Date;
}

// Folds each run of consecutive draft corrections made by the same person from the same address into one line ("Corrected
// (9 changes)", from the first change to the last), so a long editing session does not fill the certificate's audit trail. Any
// other event in between, or a different who or IP, starts a new run.
export function collapseCertificateEvents(events: CertificateEventLine[]): CertificateEventLine[] {
  const lines: CertificateEventLine[] = [];
  let run = 0;
  for (const event of events) {
    const last = lines[lines.length - 1];
    if (event.correction && last && run > 0 && last.correction && last.who === event.who && last.ip === event.ip) {
      run++;
      lines[lines.length - 1] = { ...last, label: event.label + " (" + run + " changes)", until: event.at };
      continue;
    }
    run = event.correction ? 1 : 0;
    lines.push(event);
  }
  return lines;
}
