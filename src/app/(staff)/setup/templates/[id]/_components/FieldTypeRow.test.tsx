import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FieldTypeRow } from "./FieldTypeRow";

describe("FieldTypeRow", () => {
  it("keeps S$ in capitals in the Automatic choice", () => {
    const spec = { key: "custom.price", label: "Price", type: "currency" as const, choices: [], source: "inferred" as const };
    expect(renderToStaticMarkup(<FieldTypeRow spec={spec} type={null} options="" disabled={false} onChange={vi.fn()} />)).toContain("Automatic (amount in S$)");
  });
});
