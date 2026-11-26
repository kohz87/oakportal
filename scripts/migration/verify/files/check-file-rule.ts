import type { MigrationContext } from "../../migrate/context/types";
import type { FileRule, SourceRow } from "../../migrate/engine/types";
import { migratedId } from "../../migrate/transform/storage-id";
import type { Finding } from "../types";
import { checkStoredFile } from "./check-stored-file";
import { readSourceFileHash } from "./read-source-file-hash";

export interface FileOutcome {
  findings: Finding[];
  // False when the uploads folder is not configured, so the file was not checked at all.
  checked: boolean;
}

// Checks one file reference of a row: the StoredFile it points at, the source SHA-256 (in sha256To when the spec asks
// for it), and the bytes stored for it.
export async function checkFileRule(
  ctx: MigrationContext,
  rule: FileRule,
  row: SourceRow,
  target: Record<string, unknown>,
  table: string,
  rowId: string,
): Promise<FileOutcome> {
  const key = row[rule.key];
  const linked = target[rule.to];
  const isLinked = linked !== null && linked !== undefined;
  if (rule.when && !rule.when(row)) {
    // The migrator leaves this file out on purpose (for example a generated document), so nothing is checked.
    return { findings: [], checked: true };
  }
  const make = (field: string, note: string): Finding => ({ table, id: rowId, field, kind: "file", source: null, target: null, note });
  if (typeof key !== "string" || key === "") {
    if (rule.required) return { findings: [make(rule.to, "required file has no storage key in the source")], checked: true };
    return { findings: isLinked ? [make(rule.to, "file is linked but the source has no file")] : [], checked: true };
  }
  if (ctx.uploadsDir === null) return { findings: [], checked: false };
  const source = await readSourceFileHash(ctx.uploadsDir, key);
  if (source === null) {
    if (rule.required) return { findings: [make(rule.to, "source file is not under SOURCE_UPLOADS_DIR")], checked: true };
    return { findings: isLinked ? [make(rule.to, "file is linked but the source file is missing")] : [], checked: true };
  }
  const storedId = migratedId(ctx.workspaceId, "file:" + key);
  const findings: Finding[] = [];
  if (linked !== storedId) {
    findings.push({
      table,
      id: rowId,
      field: rule.to,
      kind: "mismatch",
      source: "file present",
      target: isLinked ? String(linked) : null,
      note: "file link does not point at the copied file",
    });
  }
  if (rule.sha256To && target[rule.sha256To] !== source.sha256) {
    findings.push({
      table,
      id: rowId,
      field: rule.sha256To,
      kind: "mismatch",
      source: source.sha256,
      target: target[rule.sha256To] === null || target[rule.sha256To] === undefined ? null : String(target[rule.sha256To]),
      note: "SHA-256 in the row differs from the source file",
    });
  }
  if (rule.sizeTo && rule.sizeTo in target && Number(target[rule.sizeTo]) !== source.size) {
    findings.push({
      table,
      id: rowId,
      field: rule.sizeTo,
      kind: "mismatch",
      source: String(source.size),
      target: String(target[rule.sizeTo]),
      note: "size in the row differs from the source file",
    });
  }
  findings.push(...(await checkStoredFile(ctx.target, ctx.workspaceId, table, rowId, rule.to, storedId, source)));
  return { findings, checked: true };
}
