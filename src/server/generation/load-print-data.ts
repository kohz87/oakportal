import type { Ctx } from "@/lib/ctx/types";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import type { TemplateData } from "@/lib/templates/template-data-types";
import { loadCompanySnapshot } from "@/server/templates/load-company-snapshot";
import { findIdTargets } from "./id-numbers/find-id-targets";
import { loadFullIdNumbers } from "./id-numbers/load-full-id-numbers";

// The data an app-made template's document is filled with, twice from one snapshot: data holds the masked numbers (what is stored with
// the document), printData holds the officers' full numbers (only what is printed). Full numbers are read only when the template prints
// them (idFields) and mayPrint says so; each one read is added to secrets so a failure can be scrubbed of it.
export async function loadPrintData(
  ctx: Ctx,
  companyId: string,
  input: { idFields: readonly string[]; mayPrint: boolean; secrets: Set<string> },
): Promise<{ data: TemplateData; printData: TemplateData; idAudit: { fields: string[]; count: number } | null }> {
  const snapshot = await loadCompanySnapshot(ctx, companyId);
  const today = new Date();
  const data = buildSnapshotData({ ...snapshot, today });
  if (input.idFields.length === 0 || !input.mayPrint) return { data, printData: data, idAudit: null };
  const targets = await findIdTargets(ctx, snapshot.company.officers.flatMap((officer) => (officer.id ? ["officer:" + officer.id] : [])));
  if (targets.length === 0) return { data, printData: data, idAudit: null };
  const numbers = loadFullIdNumbers(targets);
  for (const number of numbers.values()) input.secrets.add(number);
  const officers = snapshot.company.officers.map((officer) => {
    const full = numbers.get("officer:" + officer.id);
    return full ? { ...officer, idNumberFull: full } : officer;
  });
  const printData = buildSnapshotData({ ...snapshot, company: { ...snapshot.company, officers }, today });
  return { data, printData, idAudit: { fields: [...input.idFields], count: new Set(targets.map((target) => target.person)).size } };
}
