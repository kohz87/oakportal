import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";

vi.mock("../actions/save-field-types-action", () => ({ saveFieldTypesAction: vi.fn() }));
vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: vi.fn() }) }));

import { FieldTypesCard } from "./FieldTypesCard";

const spec = (key: string, type: FieldSpec["type"], choices: string[] = []): FieldSpec => ({ key, label: "ZZ " + key, type, choices: choices.map((value) => ({ value, label: value })), source: type === "text" ? "inferred" : "set" });

describe("FieldTypesCard, person and fee", () => {
  it("shows who may be picked, the fee's service, and no type for a value the person supplies", () => {
    const html = renderToStaticMarkup(<FieldTypesCard templateId="t1" canEdit specs={[spec("nominee.name", "person", ["directors"]), spec("nominee.address", "text"), spec("nominee.fee", "fee", ["Nominee director service"])]} />);
    expect(html).toContain("Who may be picked");
    expect(html).toMatch(/checked=""\/><span>Directors/);
    expect(html).toContain("Filled in from the person chosen for ZZ nominee.name.");
    expect(html).toContain('value="Nominee director service"');
  });
});
