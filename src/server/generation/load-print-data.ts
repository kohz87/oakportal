import type { Ctx } from "@/lib/ctx/types";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import type { TemplateData } from "@/lib/templates/template-data-types";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import { findIdTargets } from "./id-numbers/find-id-targets";
import { loadFullIdNumbers } from "./id-numbers/load-full-id-numbers";

// The data an app-made template's document is filled with, twice from one snapshot: data holds the masked numbers (what is stored with
// the document), printData holds the officers' full numbers (only what is printed). Full numbers are read only when the template prints
// them (idFields) and mayPrint says so; each one read is added to secrets so a failure can be scrubbed of it. idKeys are the
// ID fields a picked person supplies and whose record each is: their full numbers come back in idValues, for the printed copy only.
// peopleIdKeys says whose record each row of the lists was read from, in the same order, for a live document.
// people are the ID fields printed for the people of repeated sections, and whose each is: numbers has theirs by that key.
export async function loadPrintData(
  ctx: Ctx,
  companyId: string,
  input: { idFields: readonly string[]; idKeys: Readonly<Record<string, string>>; people?: readonly { field: string; key: string }[]; mayPrint: boolean; secrets: Set<string>; documentYearEnd?: string | null },
): Promise<{ data: TemplateData; printData: TemplateData; idValues: Record<string, string>; numbers: ReadonlyMap<string, string>; idAudit: { fields: string[]; count: number } | null; peopleIdKeys: Record<string, (string | null)[]> }> {
  const snapshot = await loadCompanySnapshot(ctx, companyId);
  const today = new Date();
  const { documentYearEnd } = input;
  const data = buildSnapshotData({ ...snapshot, today, documentYearEnd });
  const keyOf = (kind: string) => (row: { id?: string }) => (row.id ? kind + ":" + row.id : null);
  const peopleIdKeys = { officers: snapshot.company.officers.map(keyOf("officer")), shareholders: snapshot.company.shareholders.map(keyOf("shareholder")) };
  const officerKeys = input.idFields.length > 0 ? snapshot.company.officers.flatMap((officer) => (officer.id ? ["officer:" + officer.id] : [])) : [];
  const people = input.people ?? [];
  const wanted = [...new Set([...officerKeys, ...Object.values(input.idKeys), ...people.map((one) => one.key)])];
  const masked = { data, printData: data, idValues: {}, numbers: new Map<string, string>(), idAudit: null, peopleIdKeys };
  if (wanted.length === 0 || !input.mayPrint) return masked;
  const targets = await findIdTargets(ctx, wanted);
  if (targets.length === 0) return masked;
  const numbers = loadFullIdNumbers(targets);
  for (const number of numbers.values()) input.secrets.add(number);
  const idValues = Object.fromEntries(
    Object.entries(input.idKeys).flatMap(([field, key]) => {
      const full = numbers.get(key);
      return full ? [[field, full]] : [];
    }),
  );
  const officers = snapshot.company.officers.map((officer) => {
    const full = officerKeys.length > 0 ? numbers.get("officer:" + officer.id) : undefined;
    return full ? { ...officer, idNumberFull: full } : officer;
  });
  const printData = buildSnapshotData({ ...snapshot, company: { ...snapshot.company, officers }, today, documentYearEnd });
  const listed = people.filter((one) => numbers.has(one.key)).map((one) => one.field);
  return { data, printData, idValues, numbers, idAudit: { fields: [...new Set([...input.idFields, ...Object.keys(idValues), ...listed])], count: new Set(targets.map((target) => target.person)).size }, peopleIdKeys };
}
