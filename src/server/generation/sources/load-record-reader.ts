import type { Ctx } from "@/lib/ctx/types";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import { buildOakDocDates } from "@/lib/templates/oak-doc/build-oak-doc-dates";
import { buildOakDocValues } from "@/lib/templates/oak-doc/build-oak-doc-values";
import { singaporeIsoDate } from "@/lib/templates/oak-doc/singapore-iso-date";
import type { TemplateData } from "@/lib/templates/template-data-types";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import { loadOakDocCompanyExtras } from "../load-oak-doc-company-extras";

// The company fields of a Word template: the values, the calendar date behind each date, and the stored codes its conditions compare instead of
// the printed words.
export type WordRecord = Record<"values" | "dates" | "conditions", Readonly<Record<string, string>>>;

// plain: what an Oakportal template about this financial year is filled with.
export type RecordReader = { plain: (yearEnd: string | null | undefined) => TemplateData; word: WordRecord };

// One company's record as its documents print it, read once however many documents and years there are, and worded by the same builders that
// fill the documents (load-template-data.ts, load-oak-doc-fill.ts). word is read only when a Word template asks.
export async function loadRecordReader(ctx: Ctx, companyId: string, withWord: boolean): Promise<RecordReader> {
  const snapshot = await loadCompanySnapshot(ctx, companyId);
  const today = new Date();
  const plain = (documentYearEnd?: string | null) => buildSnapshotData({ ...snapshot, today, documentYearEnd });
  if (!withWord) return { plain, word: { values: {}, dates: {}, conditions: {} } };
  const extras = await loadOakDocCompanyExtras(ctx, { companyId, incorporationIso: singaporeIsoDate(snapshot.company.incorporationDate) });
  const { incorporationDate, entityType } = snapshot.company;
  return {
    plain,
    word: {
      values: buildOakDocValues({ data: plain(), master: {}, askedTags: [], generatedBy: null, directorCount: 0, shareholderCount: 0, extra: extras.values }),
      dates: { ...buildOakDocDates({ incorporationDate, today }), ...extras.dates },
      conditions: entityType ? { "company.entityType": entityType } : {},
    },
  };
}
