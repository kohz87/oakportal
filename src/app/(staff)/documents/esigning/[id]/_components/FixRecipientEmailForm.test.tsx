import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EsigningActionState } from "../_lib/esigning-action-state";
import { FixRecipientEmailForm } from "./FixRecipientEmailForm";

const form = vi.hoisted(() => ({ state: { ok: true } as unknown }));
vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({ useKeptForm: () => ({ state: form.state, blocked: false, formProps: {} }) }));
vi.mock("../actions/fix-recipient-email-action", () => ({ fixRecipientEmailAction: vi.fn() }));
vi.mock("./CopyLinkButton", async () => {
  const { createElement } = await import("react");
  return { CopyLinkButton: ({ label }: { label: string }) => createElement("span", null, label) };
});
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  Dialog: ({ children }: { children: ReactNode }) => children,
}));

const NAME = "Mei Ling Tan";

function render(deliveryMethod: string, waiting = true) {
  return renderToStaticMarkup(
    <FixRecipientEmailForm open onClose={() => {}} envelopeId="e1" recipientId="r1" name={NAME} currentEmail="mei.ling@kopi.example" deliveryMethod={deliveryMethod} waiting={waiting} />,
  );
}

describe("the fix-email dialog", () => {
  beforeEach(() => {
    form.state = { ok: true } satisfies EsigningActionState;
  });

  it("names the signer and says, before confirming, that a link must be copied and the old one stops", () => {
    const html = render("SHARE_LINK");
    expect(html).toContain("Fix email for " + NAME);
    expect(html).toContain("No email is sent");
    expect(html).toContain("the old link stops working");
    expect(html).toContain("Save email");
    expect(html).not.toContain("Fix and resend");
  });

  it("says an email will be sent when the signer is waiting on email delivery", () => {
    const html = render("EMAIL");
    expect(html).toContain("A link will be emailed to " + NAME);
    expect(html).toContain("Fix and resend");
  });

  it("keeps the result up with the copy button and Done, in place of the form", () => {
    form.state = {
      ok: true,
      message: "Email saved. The old link no longer works.",
      warning: true,
      copy: { recipientId: "r1", label: "Copy new link for " + NAME },
    } satisfies EsigningActionState;
    const html = render("SHARE_LINK");
    expect(html).toContain('role="alert"');
    expect(html).toContain("The old link no longer works.");
    expect(html).toContain("Copy new link for " + NAME);
    expect(html).toContain("Done");
    expect(html).not.toContain("<form");
  });
});
