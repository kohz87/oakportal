import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/activate-agreement-action", () => ({ activateAgreementAction: async () => null }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  ConfirmDialog: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

const { ActivateWithoutSigningForm } = await import("./ActivateWithoutSigningForm");

describe("ActivateWithoutSigningForm", () => {
  it("says this version of the letter has not been signed, not the letter as a whole", () => {
    const html = renderToStaticMarkup(<ActivateWithoutSigningForm agreementId="a1" />).replace(/<!-- -->/g, "");
    expect(html).toContain("This version of the letter has not been signed.");
    expect(html).not.toContain("The letter has not been signed");
  });
});
