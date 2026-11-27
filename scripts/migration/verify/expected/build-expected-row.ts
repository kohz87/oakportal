import type { MigrationContext } from "../../migrate/context/types";
import { coerceForColumn } from "../../migrate/engine/coerce-for-column";
import { enumLabels } from "../../migrate/engine/enum-labels";
import type { TargetColumn } from "../../migrate/engine/target-columns";
import type { SourceRow, TableSpec } from "../../migrate/engine/types";
import { lacksParentInTenant } from "../../migrate/engine/lacks-parent-in-tenant";
import { TARGET_RELATIONS } from "../../migrate/source-map/target-relations";
import { optionalWhenMissing } from "../../migrate/engine/optional-when-missing";
import { scrubJsonColumns } from "../../migrate/engine/scrub-json-columns";
import { isNotCompared } from "./is-not-compared";
import { resolveParentId } from "./resolve-parent-id";

export type ExpectedRow =
  | { skip: true; reason: string }
  | {
      skip: false;
      data: Record<string, unknown>;
      sources: Record<string, string>;
      presenceOnly: Set<string>;
      notCompared: Set<string>;
    };

// The row the migrator would write for this source row, built the same way as its prepareRow but without any write,
// file copy or parent lookup. Parents are compared by id (ids are kept), out-of-scope parents are expected to be empty.
export async function buildExpectedRow(
  ctx: MigrationContext,
  spec: TableSpec,
  row: SourceRow,
  cols: Map<string, TargetColumn>,
): Promise<ExpectedRow> {
  const skipReason = spec.skip?.(row, ctx);
  if (skipReason) return { skip: true, reason: skipReason };

  const data: Record<string, unknown> = {};
  const sources: Record<string, string> = {};
  const handled = new Set<string>();
  const notCompared = new Set<string>();
  const presenceOnly = new Set<string>();
  try {
    for (const rule of spec.rules ?? []) {
      handled.add(rule.to);
      if (isNotCompared(rule.to)) {
        notCompared.add(rule.to);
        continue;
      }
      const from = rule.from ?? rule.to;
      sources[rule.to] = from;
      const raw = row[from];
      data[rule.to] = rule.transform ? rule.transform(raw, row, ctx) : raw;
    }
  } catch (err) {
    return { skip: true, reason: "a field could not be converted (" + (err as Error).message + ")" };
  }

  for (const rule of spec.files ?? []) {
    handled.add(rule.to);
    if (rule.sha256To) handled.add(rule.sha256To);
  }

  const parentFields: string[] = [];
  for (const [field, parent] of Object.entries(TARGET_RELATIONS[spec.target] ?? {})) {
    if (handled.has(field) || !cols.has(field)) continue;
    handled.add(field);
    parentFields.push(field);
    sources[field] = field;
    const value = row[field];
    if (value === null || value === undefined || !ctx.scope.has(parent)) {
      data[field] = null;
      continue;
    }
    if (parent === "User") {
      const carried = ctx.copied.get("User");
      if (carried !== undefined && !carried.has(String(value))) {
        // A person who is not carried over (the migrator leaves an optional link to them empty).
        if (optionalWhenMissing(spec, cols, field, parent)) {
          data[field] = null;
          continue;
        }
        return { skip: true, reason: "parent " + parent + " was not migrated" };
      }
      // Users are matched by email, so their ids may differ: only the presence of the link is compared.
      data[field] = String(value);
      presenceOnly.add(field);
      continue;
    }
    const resolved = await resolveParentId(ctx, parent, String(value));
    if (resolved === null) {
      // Links that are set after the row (deferred, or to an earlier version in the same table) stay empty when the parent is absent.
      if (spec.deferParents?.includes(field) || optionalWhenMissing(spec, cols, field, parent)) {
        data[field] = null;
        continue;
      }
      return { skip: true, reason: "parent " + parent + " was not migrated" };
    }
    data[field] = resolved;
  }

  if (lacksParentInTenant(spec, data, parentFields)) return { skip: true, reason: "no parent in this tenant" };

  for (const col of cols.values()) {
    if (handled.has(col.name) || spec.drop?.includes(col.name)) continue;
    if (col.name === "workspaceId") {
      data[col.name] = ctx.workspaceId;
    } else if (col.name in row) {
      data[col.name] = row[col.name];
      sources[col.name] = col.name;
    }
  }

  for (const [name, value] of Object.entries(data)) {
    const col = cols.get(name);
    if (!col) {
      delete data[name];
      continue;
    }
    const enums = col.dataType === "USER-DEFINED" ? await enumLabels(ctx.target, col.udtName, ctx.enumCache) : null;
    const coerced = coerceForColumn(value, col, enums);
    if (coerced.ok) {
      data[name] = coerced.value;
    } else if (col.nullable) {
      data[name] = null;
    } else {
      return { skip: true, reason: "field " + name + ": " + coerced.reason };
    }
  }
  scrubJsonColumns(data, cols);
  return { skip: false, data, sources, presenceOnly, notCompared };
}
