import type { MigrationContext } from "../context/types";
import { importSourceFile } from "../files/import-source-file";
import { TARGET_RELATIONS } from "../source-map/target-relations";
import { coerceForColumn } from "./coerce-for-column";
import { enumLabels } from "./enum-labels";
import { lacksParentInTenant } from "./lacks-parent-in-tenant";
import { moveToBin } from "./move-to-bin";
import { optionalWhenMissing } from "./optional-when-missing";
import { isStatusBearingLink } from "./status-bearing-link";
import { resolveParent } from "./resolve-parent";
import type { SourceRow, TableSpec } from "./types";
import { skipRow as SKIP, type PendingLink, type Prepared } from "./skip-row";
import type { TargetColumn } from "./target-columns";

export type { Prepared };

// Builds the Prisma data for one source row: explicit rules, files, foreign keys, then same-named columns, then type checks.
export async function prepareRow(
  ctx: MigrationContext,
  spec: TableSpec,
  row: SourceRow,
  cols: Map<string, TargetColumn>,
): Promise<Prepared> {
  const skipReason = spec.skip?.(row, ctx);
  if (skipReason) return SKIP(skipReason);

  const data: Record<string, unknown> = {};
  const handled = new Set<string>();
  const notes: string[] = [];
  try {
    for (const rule of spec.rules ?? []) {
      const raw = row[rule.from ?? rule.to];
      data[rule.to] = rule.transform ? rule.transform(raw, row, ctx) : raw;
      handled.add(rule.to);
    }
  } catch (err) {
    return SKIP(`a field could not be converted (${(err as Error).message})`, true);
  }

  for (const rule of spec.files ?? []) {
    const wanted = rule.when ? rule.when(row) : true;
    const file = wanted ? await importSourceFile(ctx, rule, row) : null;
    if (file === null && wanted && rule.required) return SKIP(`required file for ${rule.to} is missing or refused`, true);
    if (file === null && wanted && typeof row[rule.key] === "string" && row[rule.key] !== "") {
      notes.push(`file for ${rule.to} could not be copied; left empty`);
    }
    data[rule.to] = file?.id ?? null;
    handled.add(rule.to);
    if (rule.sha256To) {
      data[rule.sha256To] = file?.sha256 ?? null;
      handled.add(rule.sha256To);
    }
    if (rule.sizeTo) {
      data[rule.sizeTo] = file?.size ?? null;
      handled.add(rule.sizeTo);
    }
  }

  const parentFields: string[] = [];
  const lateLinks: PendingLink[] = [];
  let hasFoundParent = false;
  let missingParent: string | null = null;
  for (const [field, parentModel] of Object.entries(TARGET_RELATIONS[spec.target] ?? {})) {
    if (handled.has(field) || !cols.has(field)) continue;
    const value = row[field];
    handled.add(field);
    parentFields.push(field);
    if (value === null || value === undefined) {
      data[field] = null;
      continue;
    }
    if (spec.deferParents?.includes(field)) {
      data[field] = null;
      lateLinks.push({ field, parentModel, sourceParentId: String(value) });
      continue;
    }
    const parent = await resolveParent(ctx, parentModel, String(value));
    if (parent.kind === "found") {
      data[field] = parent.id;
      // A person says nothing about which workspace the row belongs to (people are shared), so only other parents count.
      if (parentModel !== "User") hasFoundParent = true;
    } else if (parent.kind === "out-of-scope") data[field] = null;
    else if (optionalWhenMissing(spec, cols, field, parentModel)) {
      // An optional link to a person who is not carried over, or to an earlier version in the same table that comes later
      // in the read: the row is kept. The person is lost from the link; the version is linked after the table is copied.
      data[field] = null;
      if (parentModel === spec.target) lateLinks.push({ field, parentModel, sourceParentId: String(value) });
      else if (isStatusBearingLink(spec.target, field)) notes.push(`${field}: the person it points to is not carried over; the row keeps its status but no person is linked`);
      else notes.push(`${field}: the ${parentModel === "User" ? "person" : parentModel} it points to is not carried over; left empty`);
    } else missingParent ??= parentModel;
  }

  // A row that belongs to this workspace through another link but loses this one is a real loss (a question whose list was not
  // copied): it is reported as a warning. A row with no parent here at all belongs to another workspace and is skipped quietly.
  if (missingParent !== null) return SKIP(`parent ${missingParent} was not migrated`, hasFoundParent);

  if (lacksParentInTenant(spec, data, parentFields)) return SKIP("no parent in this tenant");

  for (const col of cols.values()) {
    if (handled.has(col.name) || spec.drop?.includes(col.name)) continue;
    if (col.name === "workspaceId") data[col.name] = ctx.workspaceId;
    else if (col.name in row) data[col.name] = row[col.name];
  }

  for (const [name, value] of Object.entries(data)) {
    const col = cols.get(name);
    if (!col) {
      delete data[name];
      continue;
    }
    const enums = col.dataType === "USER-DEFINED" ? await enumLabels(ctx.target, col.udtName, ctx.enumCache) : null;
    const coerced = coerceForColumn(value, col, enums);
    if (!coerced.ok) {
      if (col.nullable) data[name] = null;
      else return SKIP(`field ${name}: ${coerced.reason}`, true);
    } else {
      data[name] = coerced.value;
    }
    if (data[name] === null && col.dataType.startsWith("json")) delete data[name];
  }

  const binnedFrom = moveToBin(data, cols, ctx.runAt);

  for (const col of cols.values()) {
    // Prisma sets updatedAt itself (@updatedAt has no database default), so the raw write must do it.
    if (col.name === "updatedAt" && (data[col.name] === undefined || data[col.name] === null)) data[col.name] = new Date();
    const missing = data[col.name] === undefined || data[col.name] === null;
    if (!col.nullable && !col.hasDefault && missing) {
      return SKIP(`required field ${col.name} has no value`, true);
    }
  }
  return { skip: false, data, notes, ...(binnedFrom ? { binnedFrom } : {}), ...(lateLinks.length > 0 ? { lateLinks } : {}) };
}
