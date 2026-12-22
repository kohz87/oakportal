import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

const seen = vi.hoisted(() => ({ props: null as Record<string, unknown> | null }));
vi.mock("@/components/ui", () => ({
  TextInput: (props: Record<string, unknown>) => {
    seen.props = props;
    return null;
  },
}));

import { PublicFormNameCheckControl } from "./PublicFormNameCheckControl";

const field = { id: "f1", key: "company_name", type: "COMPANY_NAME_CHECK", label: "Name", isRequired: false, isReadOnly: false, validation: {} } as unknown as PublicFormField;

describe("PublicFormNameCheckControl text box", () => {
  it("is not controlled, so text typed before the script loads is not put back to the saved value", () => {
    renderToStaticMarkup(<PublicFormNameCheckControl field={field} value="Saved" id="x" aria={{}} checkUrl="/f/x/name-check" />);
    expect(seen.props).not.toBeNull();
    expect(seen.props).not.toHaveProperty("value");
    expect(seen.props?.defaultValue).toBe("Saved");
  });
});
