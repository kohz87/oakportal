import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FieldTypeRow } from "./FieldTypeRow";

describe("FieldTypeRow", () => {
  it("keeps S$ in capitals in the Automatic choice", () => {
    const spec = { key: "custom.price", label: "Price", type: "currency" as const, choices: [], source: "inferred" as const };
    expect(renderToStaticMarkup(<FieldTypeRow spec={spec} type={null} options="" disabled={false} onChange={vi.fn()} />)).toContain("Automatic (amount in S$)");
  });

  it("calls a guessed list of Yes and No a yes or no", () => {
    const spec = { key: "bank", label: "Bank", type: "choice" as const, choices: [], source: "inferred" as const };
    expect(renderToStaticMarkup(<FieldTypeRow spec={spec} type={null} options="" disabled={false} onChange={vi.fn()} />)).toContain("Automatic (yes or no)");
  });

  // Regression: with a type set by hand, Automatic claimed to be that type.
  it("does not say what Automatic would give once a type is set by hand", () => {
    const spec = { key: "new_director.name", label: "New director", type: "person" as const, choices: [], source: "set" as const };
    const html = renderToStaticMarkup(<FieldTypeRow spec={spec} type="person" options="" disabled={false} onChange={vi.fn()} />);
    expect(html).toContain('<option value="">Automatic</option>');
  });
});
