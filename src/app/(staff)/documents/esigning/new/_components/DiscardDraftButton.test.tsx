import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DiscardDraftButton } from "./DiscardDraftButton";

const seen = vi.hoisted(() => ({
  confirm: null as null | { onConfirm: () => void; children?: { props: { children: string } } },
  variant: "",
  discard: vi.fn<(previous: unknown, form: FormData) => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
}));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useTransition: () => [false, (fn: () => void) => fn()],
}));
vi.mock("../../[id]/actions/discard-draft-action", () => ({ discardDraftAction: seen.discard }));
vi.mock("@/components/ui", () => ({
  Button: (props: { variant?: string }) => {
    seen.variant = props.variant ?? "default";
    return null;
  },
  ConfirmDialog: (props: { onConfirm: () => void }) => {
    seen.confirm = props;
    return null;
  },
}));

const back = "/companies/c1?tab=signing";

describe("DiscardDraftButton", () => {
  beforeEach(() => {
    seen.confirm = null;
    seen.discard.mockClear();
  });

  it("is a red button beside Save & Exit, and the confirmation says what happens to uploaded files", () => {
    renderToStaticMarkup(<DiscardDraftButton envelopeId="e1" />);
    expect(seen.variant).toBe("danger");
    expect(seen.confirm?.children?.props.children).toContain("Uploaded files are not deleted from storage.");
  });

  it("Discard draft sends the way back to the discard action", () => {
    renderToStaticMarkup(<DiscardDraftButton envelopeId="e1" backHref={back} />);
    seen.confirm?.onConfirm();
    expect(seen.discard).toHaveBeenCalledTimes(1);
    const form = seen.discard.mock.calls[0][1];
    expect(form.get("next")).toBe(back);
    expect(form.get("envelopeId")).toBe("e1");
  });

  it("Discard draft goes to the list when the way back is the discarded draft's own page", () => {
    renderToStaticMarkup(<DiscardDraftButton envelopeId="e1" backHref="/documents/esigning/e1" />);
    seen.confirm?.onConfirm();
    expect(seen.discard.mock.calls[0][1].get("next")).toBe("/documents/esigning");
  });
});
