import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { SigningLinkRow } from "./SigningLinkRow";

const dispatch = vi.hoisted(() => vi.fn());
const action = vi.hoisted(() => ({ state: { ok: true } as { ok: true; message?: string } }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useActionState: () => [action.state, dispatch, false],
  startTransition: (run: () => void) => run(),
}));
vi.mock("../actions/send-new-link-action", () => ({ sendNewLinkAction: vi.fn() }));
vi.mock("../actions/get-recipient-link-action", () => ({ getRecipientLinkAction: vi.fn() }));

type Element = ReactElement<Record<string, unknown>>;

describe("the recovery button of a signer with no link", () => {
  it("asks for a new link for that signer of that envelope", () => {
    const row = SigningLinkRow({
      envelopeId: "e1",
      signer: { id: "r1", name: "Mei Ling Tan", role: null, sessionVersion: 0 },
      row: { kind: "unavailable", recovery: "new-link" },
      emailsLink: true,
    }) as Element;
    const listRow = (row.props.children as Element[])[0]!;
    const button = listRow.props.right as ReactElement<{ onClick: () => void }>;
    button.props.onClick();
    const sent = dispatch.mock.calls[0]?.[0] as FormData;
    expect([sent.get("envelopeId"), sent.get("recipientId")]).toEqual(["e1", "r1"]);
  });
});

describe("the result line under a row", () => {
  it("stays while the signer is still to sign and goes once they have answered", () => {
    action.state = { ok: true, message: "Copy the link and send it yourself." };
    const under = (kind: "copy" | "signed" | "declined") => {
      const row = SigningLinkRow({
        envelopeId: "e1",
        signer: { id: "r1", name: "Mei Ling Tan", role: null, sessionVersion: 0 },
        row: { kind },
        emailsLink: false,
      }) as Element;
      return (row.props.children as (Element | null)[])[1];
    };
    expect(under("copy")?.props.state).toBe(action.state);
    expect(under("signed")).toBeNull();
    expect(under("declined")).toBeNull();
  });
});
