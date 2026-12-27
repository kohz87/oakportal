import { ownValue } from "@/lib/own-value";
import { EFFECTIVE_DATE_KEY, isSigningWords, ON_SIGNING, TYPED_FOR_IT } from "@/lib/templates/agreement/is-signing-words";
import { sayEffectiveDate, type EffectiveDateSources } from "@/lib/templates/agreement/say-effective-date";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import type { LiveDocument } from "./live-document";
import { setField } from "./set-field";

// A live document with the effective date its sources give today (say-effective-date.ts). What somebody typed in the document itself stays, but a blank is no answer, and "the date of signing" is one only while the
// agreement names no day. The same object when nothing changes, and for a document made for no agreement (sources undefined).
export function withEffectiveDate(live: LiveDocument, sources: EffectiveDateSources | undefined): LiveDocument {
  const field = ownValue(live.state.fields, EFFECTIVE_DATE_KEY);
  if (!field || !sources) return live;
  const { agreed, activated } = sources;
  const put = (change: Pick<typeof field, "value" | "source" | "sourceNote">) =>
    change.value === field.value && change.source === field.source && change.sourceNote === field.sourceNote ? live : { ...live, state: setField(live.state, { key: EFFECTIVE_DATE_KEY, person: null }, { ...field, ...change }) };
  if (field.source === "person" && !(field.value === "" ? agreed || activated : isSigningWords(field.value) && agreed)) return put({ value: field.value, source: "person", sourceNote: agreed || activated ? null : ON_SIGNING });
  const { value, says } = sayEffectiveDate(sources);
  // The same day in other letters is the same value.
  const isSame = value !== "" && isoFromText(value) !== null && isoFromText(value) === isoFromText(field.value);
  return put({ value: isSame ? field.value : value, source: says === TYPED_FOR_IT ? "batch" : "agreement", sourceNote: says === TYPED_FOR_IT ? null : says || null });
}
