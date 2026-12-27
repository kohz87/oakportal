import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { EnvelopeView } from "../_lib/envelope-types";
import { AuditTrailCard } from "./AuditTrailCard";
import { AuditTrailPanel } from "./AuditTrailPanel";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});

// The shape the app stores: the sender's own rows carry the user; the signer's rows (VIEWED, CONSENTED, SIGNED) carry none.
const at = new Date("2026-12-12T02:00:00Z");
const events = [
  ["SENT", "r1", "u1"],
  ["VIEWED", "r1", null],
  ["CONSENTED", "r1", null],
  ["SIGNED", "r1", null],
  ["SENT", "r2", null],
].map(([action, recipientId, actorUserId]) => ({ action, recipientId, actorUserId, mail: null, maybeSent: false, change: null, createdAt: at }));
const envelope = {
  recipients: [
    { id: "r1", name: "ZZ UX TEST Koh", type: "SIGNER", email: "koh@example.test" },
    { id: "r2", name: "ZZ UX TEST Lee", type: "SIGNER", email: "lee@example.test" },
  ],
  events,
} as unknown as EnvelopeView;
const staffNames = new Map([["u1", "ZZ UX TEST Koh"]]);
// The same trail as the app stores it today: the signer's rows from Oakportal carry the user's id, and the staff address matches nobody.
const portalEnvelope = {
  ...envelope,
  events: events.map((event) => (event.action === "VIEWED" || event.action === "SIGNED" ? { ...event, portalUserId: "u1" } : event)),
} as unknown as EnvelopeView;

// Renders the card, picks a person in its filter, and renders the panel again with that choice.
const pick = (staffEmails: Map<string, string>, key: string, shown = envelope) => {
  const panel = AuditTrailCard({ envelope: shown, sendsBy: "EMAIL", staffNames, staffEmails });
  hooks.next = 0;
  const select = findElements(AuditTrailPanel(panel.props), (element) => element.props["aria-label"] === "Show activity of")[0]!;
  select.props.onChange({ target: { value: key } });
  hooks.next = 0;
  return renderToStaticMarkup(<AuditTrailPanel {...panel.props} />);
};

describe("AuditTrailCard: picking a person", () => {
  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.next = 0;
  });

  it("offers a staff sender who is also the signer once, and picking them shows only their rows", () => {
    const out = pick(new Map([["u1", "KOH@example.test"]]), "r:r1");
    expect(out).toContain("ZZ UX TEST Koh (4)");
    expect(out).not.toContain("(team)");
    expect(out).toContain("Showing 4 of 5");
    expect(out.split("· ZZ UX TEST Koh")).toHaveLength(5);
    expect(out).not.toContain("· ZZ UX TEST Lee");
  });

  it("without the address proof, offers the two apart and picking the signer shows only the signer's rows", () => {
    const out = pick(new Map([["u1", "someone@example.test"]]), "r:r1");
    expect(out).toContain("ZZ UX TEST Koh (signer) (4)");
    expect(out).toContain("ZZ UX TEST Koh (team) (1)");
    expect(out).toContain("Showing 4 of 5");
  });

  it("offers one option from a portal user id alone, when the staff address matches no signer", () => {
    const out = pick(new Map([["u1", "someone@example.test"]]), "r:r1", portalEnvelope);
    expect(out).toContain("ZZ UX TEST Koh (4)");
    expect(out).not.toContain("(team)");
    expect(out).toContain("Showing 4 of 5");
  });
});
