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

  it("names the letter that was signed instead, and still asks for the reason", () => {
    const signed = "“ZZ Letter” was signed on 28 Dec 2026. Signing it did not activate the agreement: do that here.";
    const html = renderToStaticMarkup(<ActivateWithoutSigningForm agreementId="a1" signed={signed} />).replace(/<!-- -->/g, "");
    expect(html).toContain(signed + " Activating now starts the services");
    expect(html).not.toContain("has not been signed");
    expect(html).toContain("Reason for activating by hand (kept with your name in the audit log)");
    expect(html).toContain('name="reason"');
  });
});
