import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ConfirmDialogProps } from "@/components/ui/ConfirmDialog";

vi.mock("../actions/terminate-agreement-action", () => ({ terminateAgreementAction: async () => null }));
// The dialog is closed in a static render, so a plain stand-in shows its title, body and buttons.
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  ConfirmDialog: (p: ConfirmDialogProps) => (
    <section>
      <h2>{p.title}</h2>
      {p.children}
      <button>{p.cancelLabel}</button>
      <button>{p.confirmLabel}</button>
    </section>
  ),
}));
const { TerminateAgreementForm } = await import("./TerminateAgreementForm");

describe("TerminateAgreementForm wording", () => {
  it("says Cancel draft for a draft agreement", () => {
    const html = renderToStaticMarkup(<TerminateAgreementForm agreementId="a1" effective={false} liveServiceNames={[]} />);
    expect(html).toContain("<h2>Cancel draft</h2>");
    expect(html).toContain(">Keep draft<");
    expect(html).toContain("Reason for cancelling (kept in the audit log)");
    expect(html).toMatch(/>Cancel draft<\/button>/);
    expect(html).not.toMatch(/Terminat/);
  });

  it("says Terminate for an effective agreement and names the live services", () => {
    const html = renderToStaticMarkup(
      <TerminateAgreementForm agreementId="a1" effective liveServiceNames={["Corporate secretary"]} />,
    );
    expect(html).toContain("<h2>Terminate agreement</h2>");
    expect(html).toContain("Reason for terminating");
    expect(html).toContain(">Cancel<");
    expect(html).toContain("Corporate secretary");
    expect(html).not.toContain("Cancel draft");
  });
});
