import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { ToastContext } from "@/components/ui/ToastContext";
import { ResponseAnswersCard as Card } from "./ResponseAnswersCard";

// The card's copy buttons use the toast, so the cards render inside a provider as they do on the page.
function ResponseAnswersCard(props: React.ComponentProps<typeof Card>) {
  return (
    <ToastContext.Provider value={{ toast: () => undefined }}>
      <Card {...props} />
    </ToastContext.Provider>
  );
}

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

describe("ResponseAnswersCard drawn signatures", () => {
  const PNG = "data:image/png;base64,iVBORw0KGgo=";
  const sign = { id: "sign", key: "sign", type: "SIGNATURE", label: "Director signature", inputType: null };
  const name = { id: "name", key: "name", type: "SHORT_TEXT", label: "Name", inputType: null };

  it("shows a drawn signature as an image with alt text, never as raw text", () => {
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={[name, sign] as unknown as FormField[]} answers={{ name: "Mei", sign: PNG }} />);
    expect(html).toContain("<img");
    expect(html).toContain('alt="Signature of the person who filled in the form: Director signature"');
    // The data URL appears once, as the image source, and not again as text.
    expect(html.split("iVBORw0KGgo=").length - 1).toBe(1);
  });

  it("shows a typed signature name as text and a refused data URL as a plain sentence", () => {
    const typed = renderToStaticMarkup(<ResponseAnswersCard fields={[sign] as unknown as FormField[]} answers={{ sign: "Mei Ling" }} />);
    expect(typed).toContain("Mei Ling");
    expect(typed).not.toContain("<img");
    const refused = renderToStaticMarkup(<ResponseAnswersCard fields={[sign] as unknown as FormField[]} answers={{ sign: "data:text/html;base64,PHNjcmlwdD4=" }} />);
    expect(refused).not.toContain("<img");
    expect(refused).not.toContain("PHNjcmlwdD4=");
  });
});

describe("ResponseAnswersCard repeating section", () => {
  const row = (key: string, type = "SHORT_TEXT", inputType: string | null = null, label = key) => ({ id: key, key, type, label, inputType, validation: { repeatItemLabel: "Director" }, options: {}, condition: null });
  const fields = [row("co", "SHORT_TEXT", null, "Company"), row("dirs", "PAGE_BREAK", "repeat_start", "Directors"), row("name", "SHORT_TEXT", null, "Full name"), row("dirs_end", "PAGE_BREAK", "repeat_end"), row("tail", "SHORT_TEXT", null, "Notes")];

  it("shows each entry as its own card named by the item label, in question order, with no semicolon join", () => {
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={fields as unknown as FormField[]} answers={{ co: "Kopi Lane", name: ["Ann", "Bo"], tail: "ok" }} />);
    expect(html).toContain('aria-label="Director 1"');
    expect(html).toContain('aria-label="Director 2"');
    expect(html.indexOf("Kopi Lane")).toBeLessThan(html.indexOf("Director 1"));
    expect(html.indexOf("Director 2")).toBeLessThan(html.indexOf(">ok<"));
    expect(html).not.toContain("Ann; Bo");
    expect(html).not.toContain("Ann, Bo");
  });

  it("keeps the number of an entry nothing was answered in, and reads an Oakcloud list with a hole", () => {
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={fields as unknown as FormField[]} answers={{ name: ["Ann", null, "Cy"] }} />);
    expect(html).toContain("Director 1");
    expect(html).not.toContain("Director 2");
    expect(html).toContain("Director 3");
  });

  it("reads a response taken as one flat row as entry 1", () => {
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={fields as unknown as FormField[]} answers={{ name: "Ann" }} />);
    expect(html).toContain("Director 1");
    expect(html).toContain("Ann");
  });

  it("shows the name for a dropdown whose choices come from the section, not the id it stored", () => {
    const signer = { ...row("signer", "DROPDOWN", null, "Who signs"), validation: { optionsFromRepeatFieldKey: "name", optionsFromRepeatFieldIdKey: "ids" } };
    const all = [...fields, signer, row("ids", "HIDDEN")];
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={all as unknown as FormField[]} answers={{ name: ["Ann", "Bo"], ids: ["p-1", ""], signer: "new-person:1" }} />);
    expect(html).toContain("Bo");
    expect(html).not.toContain("new-person:1");
  });
});

describe("ResponseAnswersCard copy buttons", () => {
  const field = (key: string, type: string, label: string) => ({ id: key, key, type, label, inputType: null });

  it("puts a copy button on a text answer, named after its question", () => {
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={[field("a", "SHORT_TEXT", "Trading name")] as unknown as FormField[]} answers={{ a: "Kopi Lane" }} />);
    expect(html).toContain('aria-label="Copy Trading name"');
    expect(html).toContain("Kopi Lane");
  });

  it("has no copy button on a drawn signature or a file list", () => {
    const image = "data:image/png;base64,iVBORw0KGgo=";
    const html = renderToStaticMarkup(
      <ResponseAnswersCard
        fields={[field("sig", "SIGNATURE", "Signed here"), field("up", "FILE_UPLOAD", "Passport")] as unknown as FormField[]}
        answers={{ sig: image, up: ["f1"] }}
      />,
    );
    expect(html).not.toContain("aria-label=\"Copy ");
  });
});

describe("ResponseAnswersCard wording kept with the response", () => {
  const ask = (key: string, patch: object = {}) => ({ id: key, key, type: "SHORT_TEXT", label: "Question " + key, inputType: null, validation: null, options: null, condition: null, ...patch });
  const list = (...fields: object[]) => fields as unknown as FormField[];
  const NOTE = "This question was edited after this answer.";
  const SOFT = "Some questions may have been edited after they were answered.";

  it("shows answers to questions no longer on the form in a last card, and no card when there are none", () => {
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={list(ask("a"))} removed={list(ask("gone"))} answers={{ a: "x1", gone: "Mr X" }} />);
    expect(html.indexOf("Questions no longer on the form")).toBeGreaterThan(html.indexOf("x1"));
    expect(html.indexOf("Mr X")).toBeGreaterThan(html.indexOf("Questions no longer on the form"));
    expect(renderToStaticMarkup(<ResponseAnswersCard fields={list(ask("a"))} answers={{ a: "x1" }} />)).not.toContain("no longer on the form");
    expect(renderToStaticMarkup(<ResponseAnswersCard fields={[]} removed={list(ask("gone"))} answers={{ gone: "Mr X" }} />)).not.toContain("No answers were given");
  });

  it("notes only the question known to be edited, in a repeating section too", () => {
    const fields = list(ask("a"), ask("b"), ask("s", { type: "PAGE_BREAK", inputType: "repeat_start" }), ask("c"), ask("e", { type: "PAGE_BREAK", inputType: "repeat_end" }));
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={fields} answers={{ a: "x1", b: "x2", c: ["y1", "y2"] }} edited={{ edited: new Set(["b", "c"]), maybeEdited: false }} />);
    expect(html.split(NOTE).length - 1).toBe(3);
    expect(html.indexOf(NOTE)).toBeGreaterThan(html.indexOf("x1"));
    expect(html).not.toContain(SOFT);
  });

  it("says once, for the whole response, that wording may have changed when nobody can tell which", () => {
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={list(ask("a"), ask("b"))} answers={{ a: "x1", b: "x2" }} edited={{ edited: new Set(), maybeEdited: true }} />);
    expect(html.split(SOFT).length - 1).toBe(1);
    expect(html).not.toContain(NOTE);
  });

  it("never shows an answer under an information block that has its key", () => {
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={list(ask("a", { type: "PARAGRAPH", label: "Block" }))} removed={list(ask("a", { label: "Asked" }))} answers={{ a: "x1" }} />);
    expect(html.replace(/<[^>]*>/g, "|").match(/x1/g)).toHaveLength(1);
    expect(html).not.toContain("Block");
  });

  it("puts no note beside a blank answer", () => {
    const html = renderToStaticMarkup(<ResponseAnswersCard fields={list(ask("a"), ask("b"))} answers={{ a: "", b: "x2" }} edited={{ edited: new Set(["a"]), maybeEdited: false }} />);
    expect(html).not.toContain(NOTE);
  });
});
