import { isRecord } from "@/lib/db/is-record";
import { EFFECTIVE_DATE_KEY } from "@/lib/templates/agreement/is-signing-words";
import { sayEffectiveDate, type EffectiveDateSources } from "@/lib/templates/agreement/say-effective-date";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { showsDate } from "@/lib/templates/shows-date";

// What to look at in a draft without live fields (a Word file, an older text) that prints an effective date its agreement does not give, in words; null for any other. Its text can't be put right from here, so a
// person makes it again or says that the date is right. The values it was filled with hold every field there is, so only one it prints counts: the Word file has that field, or the text shows that day.
export function silentDateNeed(doc: { status: string; content: string; contentJson: unknown; liveState: unknown; placeholderData: unknown }, sources: EffectiveDateSources | undefined): string | null {
  const printed = isRecord(doc.placeholderData) ? doc.placeholderData[EFFECTIVE_DATE_KEY] : null;
  if (!sources || doc.status !== "DRAFT" || doc.liveState !== null || typeof printed !== "string") return null;
  const day = isoFromText(printed);
  const { value, says } = sayEffectiveDate(sources);
  if (day === null || day === isoFromText(value)) return null;
  const word = readOakDocMetadata(doc.contentJson);
  if (!(word ? word.fieldTags.includes(EFFECTIVE_DATE_KEY) : showsDate(doc.content, day))) return null;
  return "It was made with " + printed + " as the effective date, but the agreement says " + (value || says) + ". Make it again, or check that the date is right.";
}
