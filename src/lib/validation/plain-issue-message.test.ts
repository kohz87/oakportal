import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseOrThrow } from "./parse-or-throw";
import { ValidationError } from "@/lib/errors";

function messagesOf(schema: z.ZodType, input: unknown): Record<string, string[]> {
  try {
    parseOrThrow(schema, input);
  } catch (err) {
    if (err instanceof ValidationError) return err.fieldErrors;
    throw err;
  }
  return {};
}

describe("plain zod messages", () => {
  const schema = z.object({
    name: z.string().trim().min(1).max(10),
    dueDate: z.string().min(1),
    companyId: z.string().min(1),
    kind: z.enum(["A", "B"]),
    email: z.string().email(),
    count: z.number().int().min(2),
    tags: z.array(z.string()).min(1),
    note: z.string().min(1, "Say something."),
  });

  it("words an empty name, date and picker", () => {
    const errors = messagesOf(schema, { name: " ", dueDate: "", companyId: "", kind: "C", email: "x", count: 1, tags: [], note: "" });
    expect(errors.name).toEqual(["Enter a name."]);
    expect(errors.dueDate).toEqual(["Enter a date."]);
    expect(errors.companyId).toEqual(["Choose a company."]);
    expect(errors.kind).toEqual(["Choose an option."]);
    expect(errors.email).toEqual(["Enter a valid email address."]);
    expect(errors.count).toEqual(["Enter a number of at least 2."]);
    expect(errors.tags).toEqual(["Choose at least one option."]);
  });

  it("treats a missing value like an empty one", () => {
    expect(messagesOf(schema, {}).name).toEqual(["Enter a name."]);
  });

  it("says how long is too long", () => {
    expect(messagesOf(schema, { name: "x".repeat(11) }).name).toEqual(["Too long: keep it under 11 characters."]);
  });

  it("keeps a message the schema wrote itself", () => {
    expect(messagesOf(schema, { note: "" }).note).toEqual(["Say something."]);
  });

  it("never shows the raw zod wording", () => {
    const all = Object.values(messagesOf(schema, { name: "", count: "x", tags: 3 })).flat().join(" ");
    expect(all).not.toMatch(/Too small|Invalid input|expected string|Invalid option/);
  });

  it("summarises one wrong field as its own message and two or more as a count", () => {
    const good = { name: "ok", dueDate: "2026-01-01", companyId: "c", kind: "A", email: "a@b.co", count: 2, tags: ["a"], note: "n" };
    expect(() => parseOrThrow(schema, { ...good, name: "" })).toThrow("Enter a name.");
    expect(() => parseOrThrow(schema, { ...good, name: "", dueDate: "" })).toThrow("2 fields need attention");
  });

  it("words an exclusive bound as above or below", () => {
    expect(messagesOf(z.object({ days: z.number().int().positive() }), { days: 0 }).days).toEqual(["Enter a number above 0."]);
    expect(messagesOf(z.object({ days: z.number().lt(5) }), { days: 9 }).days).toEqual(["Enter a number below 5."]);
  });

  it("does not read candidates, update or expiresInDays as dates", () => {
    const errors = messagesOf(z.object({ candidates: z.string().min(1), expiresInDays: z.number() }), {});
    expect(errors.candidates).not.toEqual(["Enter a date."]);
    expect(errors.expiresInDays).not.toEqual(["Enter a date."]);
  });

  it("never puts a typed record key into a message", () => {
    const errors = messagesOf(z.object({ values: z.record(z.string().max(5), z.string()) }), { values: { "S1234567D-long-key": "x" } });
    expect(Object.values(errors).flat().join(" ")).not.toMatch(/1234567/i);
  });
  it("names the field for an empty date ('Enter the cessation date.') and shows a real example for one that does not exist", async () => {
    const { z } = await import("zod");
    const schema = z.object({ cessationDate: z.iso.date() });
    expect(messagesOf(schema, { cessationDate: "" }).cessationDate).toEqual(["Enter the cessation date."]);
    expect(messagesOf(schema, { cessationDate: "2027-02-31" }).cessationDate).toEqual(["Enter a real date, like 15 Mar 2027."]);
  });
  it("gives a time its own message and a date-time its own, never the date message", async () => {
    const { z } = await import("zod");
    expect(messagesOf(z.object({ startTime: z.iso.time() }), { startTime: "abc" }).startTime).toEqual(["Enter a time like 14:30 or 2:30pm."]);
    expect(messagesOf(z.object({ sentAt: z.iso.datetime() }), { sentAt: "abc" }).sentAt).toEqual(["Enter a real date and time, like 15 Mar 2027 14:30."]);
  });
});
