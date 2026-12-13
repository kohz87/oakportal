import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SignField } from "../_lib/signing-model";
import { TextFieldDialog } from "./TextFieldDialog";

describe("TextFieldDialog", () => {
  const field: SignField = {
    id: "f-name",
    documentId: "d1",
    documentName: "Share transfer.pdf",
    type: "NAME",
    page: 2,
    x: 0.1,
    y: 0.1,
    width: 0.4,
    height: 0.05,
    name: "Signer name",
    required: true,
    value: "",
  };
  const base = { field, value: "", prefill: "", box: null, problem: "", onSave: vi.fn(), onClose: vi.fn() };

  it("is titled with the field and its page and document", () => {
    const html = renderToStaticMarkup(<TextFieldDialog {...base} />);
    expect(html).toContain("Signer name");
    expect(html).toContain("Page 2 of Share transfer.pdf");
  });

  it("prefills the signer's name when the box is empty", () => {
    const html = renderToStaticMarkup(<TextFieldDialog {...base} prefill="Ravi Kumar" />);
    expect(html).toContain('value="Ravi Kumar"');
  });

  it("keeps a saved value over the prefill", () => {
    const html = renderToStaticMarkup(<TextFieldDialog {...base} value="Mei Ling Tan" prefill="Ravi Kumar" />);
    expect(html).toContain('value="Mei Ling Tan"');
    expect(html).not.toContain("Ravi Kumar");
  });

  it("stops Save when the text is over 500 characters", () => {
    const html = renderToStaticMarkup(<TextFieldDialog {...base} value={"a".repeat(501)} />);
    const save = html.split("<button").find((part) => part.includes(">Save<")) ?? "";
    expect(save).toContain("disabled");
    expect(html).toContain("Use up to 500 characters.");
  });

  it("shows the problem the server gave for this box", () => {
    const html = renderToStaticMarkup(<TextFieldDialog {...base} problem="This name is too long for its box." />);
    expect(html).toContain("This name is too long for its box.");
  });

  // autoFocus runs before the dialog records its opener, so focus would not return to the field on the page after Save.
  it("leaves focusing to the dialog, so focus can go back to the field", () => {
    expect(renderToStaticMarkup(<TextFieldDialog {...base} />).toLowerCase()).not.toContain("autofocus");
  });
});
