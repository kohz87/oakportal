import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { UnlockButton } from "./UnlockButton";

// The dialog is shut until clicked, so its content is drawn here.
vi.mock("@/components/ui", () => ({
  Button: ({ children }: { children: ReactNode }) => <button>{children}</button>,
  Dialog: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("./UnlockForm", () => ({ UnlockForm: () => <form>REASON FORM</form> }));

describe("UnlockButton", () => {
  it("says what unlocking does and asks for the reason", () => {
    const html = renderToStaticMarkup(<UnlockButton documentId="d1" />);
    expect(html).toContain(">Unlock to edit<");
    expect(html).toContain("puts the document back to draft");
    expect(html).toContain("REASON FORM");
  });

  it("links the envelope and asks no reason while the document is out for signing", () => {
    const html = renderToStaticMarkup(<UnlockButton documentId="d1" outForSigning={{ id: "env1", title: "ZZ UX TEST Pack" }} />);
    expect(html).toContain("stays locked");
    expect(html).toContain('href="/documents/esigning/env1"');
    expect(html).not.toContain("REASON FORM");
  });
});
