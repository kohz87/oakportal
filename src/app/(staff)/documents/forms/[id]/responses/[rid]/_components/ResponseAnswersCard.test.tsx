import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { ResponseAnswersCard } from "./ResponseAnswersCard";

describe("ResponseAnswersCard repeat markers", () => {
  it("keeps every answer in one card and never shows a repeat-group end as a section", () => {
    const fields = [
      { id: "a", key: "a", type: "SHORT_TEXT", label: "Question a", inputType: null },
      { id: "start", key: "start", type: "PAGE_BREAK", label: "People", inputType: "repeat_start" },
      { id: "b", key: "b", type: "SHORT_TEXT", label: "Question b", inputType: null },
      { id: "end", key: "end", type: "PAGE_BREAK", label: "End people", inputType: "repeat_end" },
      { id: "c", key: "c", type: "SHORT_TEXT", label: "Question c", inputType: null },
    ];
    const answers = { a: "x1", b: "x2", c: "x3" };
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={fields as unknown as FormField[]} answers={answers} />);
    expect(html).toContain("Answers");
    expect(html).toContain("x1");
    expect(html).toContain("x2");
    expect(html).toContain("x3");
    expect(html).not.toContain("End people");
  });

  it("numbers pages from the first one that has a question, and keeps the number of an unanswered page", () => {
    const brk = { type: "PAGE_BREAK", label: "Next page", inputType: null };
    const ask = (key: string) => ({ id: key, key, type: "SHORT_TEXT", label: "Question " + key, inputType: null });
    const fields = [{ id: "p1", key: "p1", ...brk }, ask("a"), { id: "p2", key: "p2", ...brk }, ask("b"), { id: "p3", key: "p3", ...brk }, ask("c")];
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={fields as unknown as FormField[]} answers={{ a: "x1", c: "x3" }} />);
    expect(html).toContain("Page 1");
    expect(html).toContain("Page 3");
    expect(html).not.toContain("Page 2");
    expect(html).not.toContain("Page 4");
  });
});

describe("ResponseAnswersCard show or hide rules", () => {
  const ask = (key: string, condition: unknown = null) => ({ id: key, key, type: "SHORT_TEXT", label: "Question " + key, inputType: null, condition });
  const brk = (key: string) => ({ id: key, key, type: "PAGE_BREAK", label: "Next page", inputType: null });
  const rule = { fieldKey: "a", operator: "equals", value: "yes" };

  it("lists a stored answer even when the rules would hide its question now", () => {
    const fields = [ask("a"), ask("b", rule)];
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={fields as unknown as FormField[]} answers={{ b: "Warehouse lease" }} />);
    expect(html).toContain("Warehouse lease");
  });

  it("does not count a page whose only question was hidden and left unanswered", () => {
    const fields = [ask("a"), brk("p2"), ask("b", rule), brk("p3"), ask("c")];
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={fields as unknown as FormField[]} answers={{ a: "no", c: "x3" }} />);
    expect(html).toContain("Page 2");
    expect(html).not.toContain("Page 3");
  });
});
