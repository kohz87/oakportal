import { describe, expect, it } from "vitest";
import { coerceBackupValue } from "../../../scripts/migration/migrate/source/backup/coerce-backup-value";
import { encodePgArrayLiteral } from "../../../scripts/migration/migrate/source/backup/encode-pg-array-literal";

describe("coerceBackupValue", () => {
  it("returns null for null or missing values of every kind", () => {
    expect(coerceBackupValue(null, "timestamp")).toBeNull();
    expect(coerceBackupValue(undefined, "bytea")).toBeNull();
    expect(coerceBackupValue(null, "enumArray")).toBeNull();
  });

  it("reads a timestamp without a zone as UTC, as the pg driver does", () => {
    expect(coerceBackupValue("2026-11-20T09:00:00", "timestamp")).toStrictEqual(new Date("2026-11-20T09:00:00Z"));
    expect(coerceBackupValue("2026-11-20T09:00:00.123456", "timestamp")).toStrictEqual(new Date("2026-11-20T09:00:00.123456Z"));
  });

  it("reads a timestamp with a zone at its instant", () => {
    expect(coerceBackupValue("2026-11-20T01:00:00+00:00", "timestamptz")).toStrictEqual(new Date("2026-11-20T01:00:00Z"));
    expect(coerceBackupValue("2026-11-20T09:00:00+08:00", "timestamptz")).toStrictEqual(new Date("2026-11-20T01:00:00Z"));
  });

  it("keeps dates as text, as pg does", () => {
    expect(coerceBackupValue("2026-11-20", "date")).toBe("2026-11-20");
  });

  it("turns 64-bit and numeric numbers into exact text, and keeps exact text as it is", () => {
    expect(coerceBackupValue(12345678901234, "bigint")).toBe("12345678901234");
    expect(coerceBackupValue("350.00", "numeric")).toBe("350.00");
    expect(coerceBackupValue(7, "int")).toBe(7);
    expect(coerceBackupValue(1.5, "float")).toBe(1.5);
  });

  it("reads hex bytea as a Buffer", () => {
    expect(coerceBackupValue("\\x0a0bff", "bytea")).toStrictEqual(Buffer.from([0x0a, 0x0b, 0xff]));
  });

  it("returns text, boolean and json values unchanged", () => {
    expect(coerceBackupValue("made-up", "text")).toBe("made-up");
    expect(coerceBackupValue(true, "bool")).toBe(true);
    expect(coerceBackupValue({ a: [1, "b"] }, "json")).toStrictEqual({ a: [1, "b"] });
  });

  it("keeps native arrays as arrays, and turns big and numeric array items into text", () => {
    expect(coerceBackupValue(["x", "y"], "textArray")).toStrictEqual(["x", "y"]);
    expect(coerceBackupValue([1, 2], "intArray")).toStrictEqual([1, 2]);
    expect(coerceBackupValue([true], "boolArray")).toStrictEqual([true]);
    expect(coerceBackupValue([1.5, 2], "floatArray")).toStrictEqual([1.5, 2]);
    expect(coerceBackupValue([3, "4.50"], "bigintArray")).toStrictEqual(["3", "4.50"]);
    expect(coerceBackupValue([3, "4.50"], "numericArray")).toStrictEqual(["3", "4.50"]);
  });

  it("returns enum arrays as the Postgres text form, which the pg driver hands back unparsed", () => {
    expect(coerceBackupValue(["ACTIVE", "PAUSED"], "enumArray")).toBe("{ACTIVE,PAUSED}");
    expect(encodePgArrayLiteral(["has space", 'quo"te', "back\\slash", "", "NULL"])).toBe(
      '{"has space","quo\\"te","back\\\\slash","","NULL"}',
    );
  });
});
