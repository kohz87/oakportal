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

  it("says once why nothing was sent, with no No one row beside the reason", () => {
    const failed = renderToStaticMarkup(<DistributionCard envelope={completedWith([{ ...COMPLETION, action: "EMAIL_FAILED" } as Event])} />);
    expect(failed).toContain("Could not be sent");
    const off = renderToStaticMarkup(
      <DistributionCard envelope={completedWith([{ ...COMPLETION, action: "EMAIL_FAILED", notEmailed: true } as Event])} />,
    );
    expect(off).toContain("<dt>Not sent</dt><dd>Email is not set up here: Ada Tan</dd>");
    for (const html of [failed, off]) {
      expect(html).not.toContain("No one");
      expect(html).not.toContain("Sent completed documents");
    }
  });

  it("still says Being sent when one email has failed and another is on its way", () => {
    const base = completedWith([{ ...COMPLETION, action: "EMAIL_FAILED" } as Event]);
    const envelope = {
      ...base,
      completedAt: new Date(Date.now() - 60_000),
      recipients: [...base.recipients, { id: "r2", name: "Ken Lim", email: "ken@example.test", type: "SIGNER", documentIds: [] }],
    } as unknown as EnvelopeView;
    const html = renderToStaticMarkup(<DistributionCard envelope={envelope} />);
    expect(html).toContain("<dt>Sent completed documents</dt><dd>Being sent</dd>");
    expect(html).toContain("<dt>Could not be sent</dt><dd>Ada Tan</dd>");
  });

  it("is a plain list, with no Setting and Display header row", () => {
    const html = renderToStaticMarkup(<DistributionCard envelope={completedWith([{ ...COMPLETION, action: "EMAIL_SENT" } as Event])} />);
    expect(html).toContain("<dt>Sent completed documents</dt><dd>Ada Tan</dd>");
    expect(html).not.toContain("<table");
    expect(html).not.toContain("Display");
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
