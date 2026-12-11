import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { DraftProgressCard } from "./DraftProgressCard";

const question = (key: string) => ({ id: key, key, type: "SHORT_TEXT", label: "Question " + key, inputType: null });

describe("DraftProgressCard repeat markers", () => {
  it("does not list repeat-group markers as progress steps", () => {
    const fields = [
      question("a"),
      { id: "start", key: "start", type: "PAGE_BREAK", label: "People", inputType: "repeat_start" },
      question("b"),
      { id: "end", key: "end", type: "PAGE_BREAK", label: "End people", inputType: "repeat_end" },
      question("c"),
    ];
    const html = renderToStaticMarkup(<DraftProgressCard fields={fields as unknown as FormField[]} answers={{}} progress={0} />);
    expect(html).toContain("Your answers");
    expect(html).not.toContain("People");
    expect(html).not.toContain("End people");
  });

  it("numbers real pages and never shows the builder's Next page name", () => {
    const fields = [
      { id: "p1", key: "p1", type: "PAGE_BREAK", label: "Next page", inputType: null },
      question("a"),
      { id: "p2", key: "p2", type: "PAGE_BREAK", label: "Next page", inputType: null },
      question("b"),
    ];
    const html = renderToStaticMarkup(<DraftProgressCard fields={fields as unknown as FormField[]} answers={{}} progress={0} />);
    expect(html).toContain("Page 1");
    expect(html).toContain("Page 2");
    expect(html).not.toContain("Page 3");
    expect(html).not.toContain("Next page");
  });
});

describe("DraftProgressCard hidden questions", () => {
  it("does not count a question hidden by its rule", () => {
    const fields = [question("a"), { ...question("b"), condition: { fieldKey: "a", operator: "equals", value: "yes" } }];
    const html = renderToStaticMarkup(<DraftProgressCard fields={fields as unknown as FormField[]} answers={{ a: "no" }} progress={100} />);
    expect(html).toContain("100%");
    expect(html).toContain("Complete");
  });
});
