import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AssignClientOwnerDialog } from "./AssignClientOwnerDialog";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("../actions/assign-client-owner-action", () => ({ assignClientOwnerAction: vi.fn() }));

describe("AssignClientOwnerDialog", () => {
  it("states that the owner covers every service of the client before the owner field", () => {
    const html = renderToStaticMarkup(
      <AssignClientOwnerDialog
        clientServiceId="s1"
        companyName="Harbourline Logistics"
        ownerUserId={null}
        ownerOptions={[
          { value: "", label: "No owner" },
          { value: "u1", label: "Mei Ling Tan" },
        ]}
        closeHref="/services"
      />,
    );
    expect(html).toContain("Assign client owner");
    expect(html).toContain("applies to every service for Harbourline Logistics.");
    expect(html.indexOf("applies to every service")).toBeLessThan(html.indexOf("<select"));
    expect(html).toContain('name="owner"');
    expect(html).toContain("Mei Ling Tan");
    expect(html).toContain("Save owner");
    expect(html).toContain('value="s1"');
  });
});
