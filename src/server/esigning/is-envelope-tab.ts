import { ENVELOPE_TAB_KEYS, type EnvelopeTabKey } from "./envelope-tabs";

export function isEnvelopeTab(value: string): value is EnvelopeTabKey {
  return (ENVELOPE_TAB_KEYS as readonly string[]).includes(value);
}
