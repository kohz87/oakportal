import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { DistributionCard } from "./DistributionCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));

type Event = EnvelopeView["events"][number];

// A made-up completion mail event; the tests list the ones they need.
const COMPLETION = {
  createdAt: new Date("2026-12-12T00:00:00Z"),
  recipientId: "r1",
  change: null,
  mail: "completion",
  maybeSent: false,
};

// A completed envelope with one signer, and the given trail.
const completedWith = (events: Event[]) =>
  ({
    status: "COMPLETED",
    completedAt: new Date("2026-12-01T00:00:00Z"),
    pdfGenerationStatus: "COMPLETED",
    events,
    recipients: [{ id: "r1", name: "Ada Tan", email: "ada@example.test", type: "SIGNER", documentIds: [] }],
    documents: [],
    completionCopyEmails: [],
    notifySignersOnCompletion: true,
    copyCcOnCompletion: false,
  }) as unknown as EnvelopeView;

describe("DistributionCard", () => {
  it("lists who was sent the completed documents", () => {
    const html = renderToStaticMarkup(<DistributionCard envelope={completedWith([{ ...COMPLETION, action: "EMAIL_SENT" } as Event])} />);
    expect(html).toContain("Sent completed documents");
    expect(html).toContain("Ada Tan");
  });

  it("says No one when mail was recorded but none was sent", () => {
    const html = renderToStaticMarkup(<DistributionCard envelope={completedWith([{ ...COMPLETION, action: "EMAIL_FAILED" } as Event])} />);
    expect(html).toContain("Could not be sent");
    expect(html).toContain("No one");
  });

  it("adds the rows for mail that may not have arrived and for missing links", () => {
    const html = renderToStaticMarkup(
      <DistributionCard
        envelope={completedWith([
          { ...COMPLETION, action: "EMAIL_SENT", maybeSent: true } as Event,
          { ...COMPLETION, action: "EMAIL_SENT", recipientId: null, noLinks: true, to: "ops@example.test" } as Event,
        ])}
      />,
    );
    expect(html).toContain("May not have arrived");
    expect(html).toContain("Download links");
  });

  it("says nothing is recorded for an older envelope", () => {
    const html = renderToStaticMarkup(<DistributionCard envelope={completedWith([])} />);
    expect(html).toContain("Not recorded");
  });

  it("gives a sender who could not be mailed a row of their own, not a failed address", () => {
    const events = [
      { ...COMPLETION, action: "EMAIL_SENT" } as Event,
      { ...COMPLETION, action: "EMAIL_FAILED", recipientId: null, noSender: true } as Event,
    ];
    const html = renderToStaticMarkup(<DistributionCard envelope={completedWith(events)} />);
    expect(html).toContain("the sender is no longer active");
    expect(html).not.toContain("Could not be sent");
    expect(html).not.toContain("an address not recorded");
  });

  it("says Being sent while the sender's copy is the only mail on its way", () => {
    const envelope = {
      ...completedWith([]),
      completedAt: new Date(Date.now() - 60_000),
      notifySignersOnCompletion: false,
      sender: { name: "Priya Nair", email: "priya@example.test" },
    } as EnvelopeView;
    const html = renderToStaticMarkup(<DistributionCard envelope={envelope} />);
    expect(html).toContain("Being sent");
    expect(html).not.toContain("No completion emails are planned");
  });
});
