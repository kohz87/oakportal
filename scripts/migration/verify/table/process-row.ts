import type { VerifyContext } from "../context/verify-context";
import { claimUnique, findDuplicate } from "../../migrate/engine/check-unique";
import type { TargetColumn } from "../../migrate/engine/target-columns";
import type { SourceRow, TableSpec } from "../../migrate/engine/types";
import { compareFields } from "../compare/compare-fields";
import { buildExpectedRow } from "../expected/build-expected-row";
import { checkRowFiles } from "../files/check-row-files";
import { requiredFileProblem } from "../files/required-file-problem";
import { FIELD_COMPARE_TABLES } from "../specs/field-compare-tables";
import { findTargetRow } from "../target/find-target-row";
import type { TableVerification } from "../types";
import { countSkip } from "./count-skip";
import { checkRowIdNumbers } from "./check-row-id-number";
import { countRowJsonIdNumbers } from "./count-row-json-id-numbers";
import { ignoredFields } from "./ignored-fields";

// Verifies one source row: whether the mapping writes it, whether the workspace holds it, and its fields, ID number and
// files. Nothing is written.
export async function processRow(
  ctx: VerifyContext,
  spec: TableSpec,
  row: SourceRow,
  cols: Map<string, TargetColumn>,
  tv: TableVerification,
): Promise<void> {
  const expected = await buildExpectedRow(ctx, spec, row, cols);
  if (expected.skip) {
    countSkip(tv, expected.reason);
    return;
  }
  const fileProblem = await requiredFileProblem(ctx, spec, row);
  if (fileProblem !== null) {
    countSkip(tv, fileProblem);
    return;
  }
  const sourceId = row.id === undefined || row.id === null ? null : String(row.id);
  const duplicate = findDuplicate(ctx, spec, expected.data);
  if (duplicate) {
    // The migrator merges or skips a duplicate unless the spec blanks named fields (R6); the verifier does the same.
    if (typeof spec.onDuplicate !== "object") {
      countSkip(tv, duplicate.reason);
      return;
    }
    for (const field of spec.onDuplicate.blank) expected.data[field] = null;
  }
  const found = await findTargetRow(ctx.target, spec, expected.data);
  const inWorkspace = found !== null && (found.workspaceId === undefined || found.workspaceId === ctx.workspaceId);
  claimUnique(ctx, spec, expected.data, inWorkspace && found !== null ? String(found.id) : sourceId ?? "");
  tv.verifiedWritable += 1;
  if (!inWorkspace || found === null) {
    tv.missing += 1;
    tv.findings.push({
      table: spec.target,
      id: sourceId,
      field: "row",
      kind: "missing-in-target",
      source: null,
      target: null,
      note: "the row the mapping writes is not in the workspace",
    });
    return;
  }
  tv.matched += 1;
  if (found.deletedAt !== null && found.deletedAt !== undefined) tv.inBin += 1;
  const id = String(found.id);
  tv.idNumberJsonValues += countRowJsonIdNumbers(cols, found);
  if (FIELD_COMPARE_TABLES.includes(spec.target)) {
    tv.fieldRows += 1;
    tv.findings.push(
      ...compareFields({
        table: spec.target,
        id,
        expected: expected.data,
        sources: expected.sources,
        presenceOnly: expected.presenceOnly,
        ignore: ignoredFields(spec, expected.notCompared),
        source: row,
        target: found,
        showMasked: ctx.showMasked,
      }),
    );
  }
  tv.findings.push(...checkRowIdNumbers(spec, row, expected.data, found, id));
  for (const outcome of await checkRowFiles(ctx, spec, row, found, id)) {
    if (outcome.checked) tv.fileChecks += 1;
    else tv.fileNotChecked += 1;
    tv.findings.push(...outcome.findings);
  }
}
