export interface CertificateEventLine {
  at: Date;
  label: string;
  who: string | null;
  ip: string | null;
  // True when staff did it (created, sent, reminder, resend, email fix, unlock, draft edit, voided): who is then the signer it was done to; the certificate shows no address for staff.
  staff?: boolean;
  // True when the event was done to the named signer by the system (automatic reminder): reads "to <signer>" with no address shown.
  to?: boolean;
  // True when the named signer's link was only made, not sent: reads "for <signer>".
  linkOnly?: boolean;
  // True for a plain correction (draft edit or after-send), the only kind that folds into a run.
  correction?: boolean;
  // True when the correction was made before the first send; a run never mixes draft edits and later corrections.
  draft?: boolean;
  // The staff member who made it (user id), so edits by two people never fold into one line. Null when not recorded.
  actor?: string | null;
  // Set on a folded run: the time of the last change (at is the first).
  until?: Date;
}

// Folds each run of consecutive corrections made by the same staff member from the same address into one line ("Draft edited
// (9 changes)", from the first change to the last), so a long editing session does not fill the certificate's audit trail. Any
// other event in between, or a different who or IP, starts a new run.
export function collapseCertificateEvents(events: CertificateEventLine[]): CertificateEventLine[] {
  const lines: CertificateEventLine[] = [];
  let run = 0;
  for (const event of events) {
    const last = lines[lines.length - 1];
    if (event.correction && last && run > 0 && last.correction && last.who === event.who && last.ip === event.ip && (last.actor ?? null) === (event.actor ?? null) && Boolean(last.draft) === Boolean(event.draft)) {
      run++;
      lines[lines.length - 1] = { ...last, label: event.label + " (" + run + " changes)", until: event.at };
      continue;
    }
    run = event.correction ? 1 : 0;
    lines.push(event);
  }
  return lines;
}
