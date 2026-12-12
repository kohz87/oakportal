import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CancelWizardButton } from "./CancelWizardButton";

const seen = vi.hoisted(() => ({
  links: [] as string[],
  buttons: [] as { label: unknown; onClick: () => void }[],
  push: vi.fn(),
  discard: vi.fn<(previous: unknown, form: FormData) => Promise<{ ok: boolean }>>(async () => ({ ok: true })),
}));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: seen.push }) }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useTransition: () => [false, (fn: () => void) => fn()],
}));
vi.mock("../../[id]/actions/discard-draft-action", () => ({ discardDraftAction: seen.discard }));
vi.mock("@/components/ui", () => ({
  ButtonLink: ({ href }: { href: string }) => {
    seen.links.push(href);
    return null;
  },
  Button: ({ children, onClick }: { children: unknown; onClick: () => void }) => {
    seen.buttons.push({ label: children, onClick });
    return null;
  },
  Dialog: ({ children }: { children: unknown }) => children,
}));

const back = "/companies/c1?tab=signing";

describe("CancelWizardButton", () => {
  beforeEach(() => {
    seen.links.length = 0;
    seen.buttons.length = 0;
    seen.push.mockClear();
    seen.discard.mockClear();
  });

  it("with no envelope yet, Cancel goes back where the person came from", () => {
    renderToStaticMarkup(<CancelWizardButton envelopeId={null} backHref={back} />);
    expect(seen.links).toEqual([back]);
  });

  it("Keep draft goes back where the person came from", () => {
    renderToStaticMarkup(<CancelWizardButton envelopeId="e1" backHref={back} />);
    seen.buttons.find((button) => button.label === "Keep draft")?.onClick();
    expect(seen.push).toHaveBeenCalledWith(back);
  });

  it("Discard draft sends the way back to the discard action", () => {
    renderToStaticMarkup(<CancelWizardButton envelopeId="e1" backHref={back} />);
    seen.buttons.find((button) => button.label === "Discard draft")?.onClick();
    expect(seen.discard).toHaveBeenCalledTimes(1);
    const form = seen.discard.mock.calls[0][1];
    expect(form.get("next")).toBe(back);
    expect(form.get("envelopeId")).toBe("e1");
  });

  it("Discard draft goes to the list when the way back is the discarded draft's own page", () => {
    renderToStaticMarkup(<CancelWizardButton envelopeId="e1" backHref="/documents/esigning/e1" />);
    seen.buttons.find((button) => button.label === "Discard draft")?.onClick();
    expect(seen.discard.mock.calls[0][1].get("next")).toBe("/documents/esigning");
  });
});
