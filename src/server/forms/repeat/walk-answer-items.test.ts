import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { walkAnswerItems } from "./walk-answer-items";

const row = (key: string, type = "SHORT_TEXT", inputType: string | null = null, label = key): FormField => ({ id: key, key, type, label, inputType, validation: {}, options: {}, condition: null }) as unknown as FormField;

describe("walkAnswerItems", () => {
  const fields = [row("a"), row("dirs", "PAGE_BREAK", "repeat_start", "Directors"), row("name"), row("dirs_end", "PAGE_BREAK", "repeat_end"), row("b")];

  it("turns a section into one item in place of its markers and questions, and keeps the rest in order", () => {
    const items = walkAnswerItems(fields, { name: ["Ann", "Bo"] });
    expect(items.map((item) => (item.kind === "field" ? item.field.key : "section"))).toEqual(["a", "section", "b"]);
    const section = items[1]!;
    if (section.kind !== "repeat") throw new Error("expected the section");
    expect(section.data.entries.map((card) => card.title)).toEqual(["Entry 1", "Entry 2"]);
    expect(section.asks).toBe(true);
  });

  it("gives a section with nothing stored no entries", () => {
    const section = walkAnswerItems(fields, {})[1]!;
    expect(section.kind === "repeat" && section.data.entries).toEqual([]);
  });
});
