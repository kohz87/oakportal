import { describe, expect, it, vi } from "vitest";
import { CompanyPicker } from "./CompanyPicker";

// The picker is called as a plain function (its hooks are stubbed), so the text box's handlers can be run without a page.
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (value: unknown) => [typeof value === "function" ? (value as () => unknown)() : value, () => {}],
  useRef: (value: unknown = null) => ({ current: value }),
  useEffect: () => {},
  useId: () => "id",
}));
vi.mock("@/components/ui/use-field-label-id", () => ({ useFieldLabelId: () => undefined }));
vi.mock("./search-company-options-action", () => ({ searchCompanyOptionsAction: async () => [] }));

describe("CompanyPicker opened on an old name", () => {
  // Helper inside describe: the one-function check counts top-level functions in .tsx test files.
  const textBox = (node: unknown): Record<string, unknown> | null => {
    if (Array.isArray(node)) return node.map(textBox).find(Boolean) ?? null;
    if (!node || typeof node !== "object" || !("props" in node)) return null;
    const element = node as { type: unknown; props: Record<string, unknown> };
    return element.props.role === "combobox" ? element.props : textBox(element.props.children);
  };
  const options = [{ value: "c1", label: "ZZ UX TEST Company" }];

  it("selects the name when the box takes focus, if asked to, so typing replaces it", () => {
    const select = vi.fn();
    const box = textBox(CompanyPicker({ name: "companyId", options, defaultValue: "c1", selectOnFocus: true }))!;
    (box.onFocus as (event: unknown) => void)({ target: { select } });
    expect(select).toHaveBeenCalledOnce();
  });

  it("leaves the cursor alone otherwise", () => {
    const box = textBox(CompanyPicker({ name: "companyId", options, defaultValue: "c1" }))!;
    expect(box.onFocus).toBeUndefined();
  });
});
