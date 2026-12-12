import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { LoadedAgreementView } from "@/server/agreements/load-agreement";

vi.mock("../actions/terminate-agreement-action", () => ({ terminateAgreementAction: async () => null }));
vi.mock("../actions/activate-agreement-action", () => ({ activateAgreementAction: async () => null }));

const { AgreementActivationCard } = await import("./AgreementActivationCard");

describe("AgreementActivationCard status label", () => {
  it("reads Terminated for an agreement that was live before it was cancelled", () => {
    const view = { id: "a1", status: "CANCELLED", cancelledAt: "2026-12-01T04:00:00.000Z", activatedAt: "2026-11-18T02:00:00.000Z" } as unknown as LoadedAgreementView;
    // React puts comment markers between text parts; strip them so the wording reads as one string.
    const html = renderToStaticMarkup(<AgreementActivationCard view={view} />).replace(/<!-- -->/g, "");
    expect(html).toContain("Terminated");
    expect(html).toContain("Terminated on 1 Dec 2026.");
    expect(html).not.toContain("Cancelled");
  });

  it("reads Cancelled draft for an agreement that was never activated", () => {
    const view = { id: "a1", status: "CANCELLED", cancelledAt: "2026-12-01T04:00:00.000Z", activatedAt: null } as unknown as LoadedAgreementView;
    const html = renderToStaticMarkup(<AgreementActivationCard view={view} />).replace(/<!-- -->/g, "");
    expect(html).toContain("Cancelled draft");
    expect(html).toContain("Cancelled on 1 Dec 2026.");
    expect(html).not.toContain("Terminated");
  });
});

describe("AgreementActivationCard activation button", () => {
  it("asks for a reason, through a dialog, when the letter was never signed", () => {
    const view = { id: "a1", status: "DRAFT", activationStatus: "NOT_READY", letterSigned: false } as unknown as LoadedAgreementView;
    const html = renderToStaticMarkup(<AgreementActivationCard view={view} />);
    expect(html).toContain("Activate without signing…");
    expect(html).not.toContain("Activate services");
  });

  it("keeps Activate services, with no reason, for the retry after a signed letter", () => {
    const view = { id: "a1", status: "DRAFT", activationStatus: "FAILED_RETRYABLE", letterSigned: true } as unknown as LoadedAgreementView;
    const html = renderToStaticMarkup(<AgreementActivationCard view={view} />);
    expect(html).toContain("Activate services");
    expect(html).not.toContain("Activate without signing");
  });
});
