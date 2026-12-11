import { ESIGNING_LIST_HREF } from "./esigning-list-href";

// The address that reopens a draft in the wizard. A return address other than the list is kept as ?back=.
export function wizardResumeHref(envelopeId: string, backHref: string): string {
  const base = "/documents/esigning/new?envelope=" + envelopeId;
  return backHref !== ESIGNING_LIST_HREF ? base + "&back=" + encodeURIComponent(backHref) : base;
}
