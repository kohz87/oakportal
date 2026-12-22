import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { isTakeableStep } from "./is-takeable-step";
import { takeableStepWhere } from "./takeable-step-where";

// A small reader for the Prisma where shape takeableStepWhere builds. It proves the database filter and the in-memory predicate agree.
interface Row {
  status: string;
  availableAt: Date;
  leaseExpiresAt: Date | null;
  attempts: number;
}

function matchesWhere(row: Row, now: Date): boolean {
  const where = takeableStepWhere(now) as { OR: Record<string, Record<string, unknown>>[] };
  return where.OR.some((branch) =>
    Object.entries(branch).every(([field, cond]) => {
      const value = (row as unknown as Record<string, unknown>)[field];
      if (field === "status") {
        const allowed = (cond as { in?: string[] }).in;
        return allowed ? allowed.includes(String(value)) : value === cond;
      }
      const bound = cond as { lte?: Date; lt?: Date | number };
      if (bound.lte !== undefined) return value instanceof Date && value.getTime() <= (bound.lte as Date).getTime();
      if (typeof bound.lt === "number") return typeof value === "number" && value < bound.lt;
      if (bound.lt !== undefined) return value instanceof Date && value.getTime() < bound.lt.getTime();
      return false;
    }),
  );
}

describe("takeableStepWhere agrees with isTakeableStep (property)", () => {
  it("takes exactly the same rows in memory and in the database filter", () => {
    const base = new Date("2026-12-21T00:00:00Z").getTime();
    const dateArb = fc.integer({ min: -60_000, max: 60_000 }).map((delta) => new Date(base + delta));
    const rowArb: fc.Arbitrary<Row> = fc.record({
      status: fc.constantFrom("PENDING", "FAILED_RETRYABLE", "PROCESSING", "SUCCEEDED", "NEEDS_ATTENTION", "DISMISSED"),
      availableAt: dateArb,
      leaseExpiresAt: fc.option(dateArb, { nil: null }),
      attempts: fc.integer({ min: 0, max: 7 }),
    });
    fc.assert(
      fc.property(rowArb, dateArb, (row, now) => {
        expect(matchesWhere(row, now)).toBe(isTakeableStep(row, now));
      }),
    );
  });
});
