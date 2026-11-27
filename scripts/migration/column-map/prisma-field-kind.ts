import type { SourceValueKind } from "../migrate/source/backup/source-value-kind";
import type { FieldDef } from "./parse-field-line";

const SCALARS: Record<string, SourceValueKind> = {
  String: "text",
  Int: "int",
  BigInt: "bigint",
  Float: "float",
  Decimal: "numeric",
  Boolean: "bool",
  DateTime: "timestamp",
  Json: "json",
  Bytes: "bytea",
};

const LISTS: Record<string, SourceValueKind> = {
  String: "textArray",
  Int: "intArray",
  BigInt: "bigintArray",
  Float: "floatArray",
  Decimal: "numericArray",
  Boolean: "boolArray",
};

// The kind of one column, from its Prisma type and native-type attribute. Returns null for a relation field (no column).
// A type it does not know is an error, so the map is never guessed.
export function prismaFieldKind(field: FieldDef, enums: ReadonlySet<string>, models: ReadonlySet<string>): SourceValueKind | null {
  if (models.has(field.type) || field.attrs.includes("@relation(")) return null;
  if (enums.has(field.type)) return field.list ? "enumArray" : "text";
  if (field.list) {
    if (Object.hasOwn(LISTS, field.type)) return LISTS[field.type];
    throw new Error("No backup kind for list type " + field.type + " (" + field.name + ")");
  }
  if (!Object.hasOwn(SCALARS, field.type)) throw new Error("No backup kind for type " + field.type + " (" + field.name + ")");
  if (field.type === "DateTime") {
    if (/@db\.Date\b/.test(field.attrs)) return "date";
    if (/@db\.Timestamptz/.test(field.attrs)) return "timestamptz";
    if (/@db\.Time\b|@db\.Timetz/.test(field.attrs)) throw new Error("No backup kind for a time column (" + field.name + ")");
  }
  if (field.type === "Int" && /@db\.(SmallInt)/.test(field.attrs)) return "int";
  return SCALARS[field.type];
}
