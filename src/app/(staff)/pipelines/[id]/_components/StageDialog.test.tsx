import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { StageDialog } from "./StageDialog";

vi.mock("./StageForm", () => ({ StageForm: () => null }));

describe("StageDialog", () => {
  it("renders the Edit button small when size is sm", () => {
    const html = renderToStaticMarkup(
      <StageDialog versionId="v1" options={[]} label="Edit" size="sm" />,
    );
    expect(html).toContain(`class="${buttonClasses({ size: "sm" })}"`);
  });

  it("keeps the default size without the prop", () => {
    const html = renderToStaticMarkup(<StageDialog versionId="v1" options={[]} label="Edit" />);
    expect(html).toContain(`class="${buttonClasses({ size: "md" })}"`);
    expect(html).not.toContain(`class="${buttonClasses({ size: "sm" })}"`);
  });
});
