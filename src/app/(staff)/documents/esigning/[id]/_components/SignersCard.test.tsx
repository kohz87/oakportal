import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { SignersCard } from "./SignersCard";

vi.mock("./SignerActions", () => ({
  SignerActions: ({ signer, mailProblem, turnHeld }: { signer: { name: string }; mailProblem: boolean; turnHeld: boolean }) => (
    <i>
      actions for {signer.name}
      {mailProblem ? " copy first" : ""}
      {turnHeld ? " after others" : ""}
    </i>
  ),
}));
vi.mock("./CopyAllLinksButton", () => ({ CopyAllLinksButton: () => <i>copy all links</i> }));

const MEI = {
  id: "r1", name: "Mei Ling Tan", type: "SIGNER", status: "NOTIFIED", role: null, email: "mei.ling@kopi.example", signingOrder: 1,
  signingGroup: null, viewedAt: null, signedAt: null, declinedAt: null, declineReason: null, accessCodeLocked: false, sessionVersion: 0,
  nextReminderAt: null, linkAvailable: true,
};
const ARUN = { ...MEI, id: "r2", name: "Arun Nair", signingOrder: 2 };
const render = (patch: object = {}, sendsBy = "EMAIL", canUpdate = true) =>
  renderToStaticMarkup(
    <SignersCard
      envelope={{ id: "e1", status: "SENT", deliveryMethod: sendsBy, signingOrder: "PARALLEL", recipients: [MEI], events: [], ...patch } as unknown as EnvelopeView}
      sendsBy={sendsBy}
      canUpdate={canUpdate}
    />,
  );

describe("SignersCard", () => {
  it("shows the email and both times in the signer's row, with a dash until they happen", () => {
    const html = render({ recipients: [{ ...MEI, status: "SIGNED", viewedAt: new Date("2026-12-01T02:00:00Z"), signedAt: new Date("2026-12-02T03:00:00Z") }] });
    expect(html).toContain("mei.ling@kopi.example");
    expect(html).toContain("1 Dec 2026");
    expect(html).toContain("2 Dec 2026");
    expect(render()).toContain("—");
  });

  it("puts the actions in the row only on a live envelope for someone who may update", () => {
    expect(render()).toContain("actions for Mei Ling Tan");
    expect(render({}, "EMAIL", false)).not.toContain("actions for");
    expect(render({ status: "COMPLETED" })).not.toContain("actions for");
  });

  it("keeps the row actions on a completed envelope for a signed signer who is locked out", () => {
    const locked = { ...MEI, status: "SIGNED", accessCodeLocked: true };
    const html = render({ status: "COMPLETED", recipients: [locked] });
    expect(html).toContain("actions for Mei Ling Tan");
    expect(html).not.toContain("copy all links");
    expect(render({ status: "VOIDED", recipients: [locked] })).not.toContain("actions for");
    expect(render({ status: "COMPLETED", recipients: [locked] }, "EMAIL", false)).not.toContain("actions for");
  });

  it("never speaks of an earlier signer when everyone signs at once", () => {
    const html = render({ recipients: [MEI, { ...ARUN, status: "QUEUED", linkAvailable: false }] });
    expect(html).not.toContain("earlier");
    expect(html).not.toContain("Waiting for");
    expect(html).toContain("Link not sent yet");
  });

  it("says who is waited for when signing one by one, listing signers in that order", () => {
    const html = render({ signingOrder: "SEQUENTIAL", recipients: [{ ...ARUN, status: "QUEUED", linkAvailable: false }, MEI] });
    expect(html).toContain("Waiting for Mei Ling Tan");
    expect(html.indexOf("mei.ling@kopi.example")).toBeLessThan(html.indexOf("Arun Nair"));
    expect(html).toContain("Signing one by one");
  });

  it("shows a signer who had not finished a stopped envelope as stopped", () => {
    expect(render({ status: "VOIDED" })).toContain("Voided");
  });

  it("says Notified for an emailed signer, and Link ready, once, for a shared or never-emailed link", () => {
    expect(render()).toContain("Notified");
    expect(render()).not.toContain("Link ready");
    expect(render()).not.toContain("Link sent");
    for (const html of [render({}, "SHARE_LINK"), render({ events: [{ action: "EMAIL_FAILED", recipientId: "r1", mail: "invite", notEmailed: true }] })]) {
      expect(html).toContain('<span class="pill t-amber" title="Link ready">');
      expect(html).not.toContain("Notified");
      expect(html).not.toContain("Link ready to share");
    }
    const opened = { ...MEI, status: "VIEWED", viewedAt: new Date("2026-12-02T03:00:00Z") };
    expect(render({ recipients: [opened] }, "SHARE_LINK")).toContain("Viewed");
    expect(render({ recipients: [opened] }, "SHARE_LINK")).not.toContain("Link ready");
  });

  it("never says Link ready on a declined envelope: a waiting shared-link signer has not signed", () => {
    const html = render({ status: "DECLINED" }, "SHARE_LINK");
    expect(html).toContain("Not signed");
    expect(html).toContain("Signing closed");
    expect(html).not.toContain("Link ready");
    expect(html).not.toContain("Notified");
  });

  it("never says Link ready when there is no stored link", () => {
    const html = render({ recipients: [{ ...MEI, linkAvailable: false }] }, "SHARE_LINK");
    expect(html).toContain('title="Waiting"');
    expect(html).toContain("Link unavailable");
    expect(html).not.toContain("Link ready");
  });

  it("keeps Notified for an emailed signer after email is switched off", () => {
    // The page then words delivery as a shared link, but this envelope was sent by email.
    const html = render({ deliveryMethod: "EMAIL" }, "SHARE_LINK");
    expect(html).toContain("Notified");
    expect(html).not.toContain("Link ready");
  });

  it("draws no line under the last signer on a phone", () => {
    expect(readFileSync("src/styles/esigning-envelope.css", "utf8")).toContain(".esg-signers table.t tbody tr:last-child { border-bottom: 0; }");
  });

  it("is inset like every other card, not flush", () => {
    expect(render()).toContain('class="card esg-signers"');
    const css = readFileSync("src/styles/esigning-envelope.css", "utf8");
    expect(css).toContain(".esg-signers table.t th:first-child, .esg-signers table.t td:first-child { padding-left: 0; }");
    expect(css).toContain(".esg-signers table.t td { padding-inline: 0; }");
  });

  it("offers to copy all links only when links are shared by hand", () => {
    expect(render({}, "SHARE_LINK")).toContain("copy all links");
    expect(render()).not.toContain("copy all links");
    expect(render({}, "SHARE_LINK", false)).not.toContain("copy all links");
  });

  it("lists the CC people under the signers, in the same columns and with no actions", () => {
    const priya = { id: "c1", name: "Priya Raman", type: "CC", email: "priya@kopi.example" };
    const html = render({ recipients: [priya, MEI] });
    expect(html.match(/<table/g)).toHaveLength(1);
    expect(html).toContain("Gets a copy when completed");
    expect(html.indexOf("mei.ling@kopi.example")).toBeLessThan(html.indexOf("priya@kopi.example"));
    expect(html).not.toContain("actions for Priya Raman");
    expect(render({ recipients: [priya, MEI], copyCcOnCompletion: false })).toContain("Not sent the completed documents");
  });

  it("tells the row's actions whether anyone signs before them", () => {
    const later = { ...MEI, id: "r2", name: "Arun Nair", status: "QUEUED", signingOrder: 2 };
    expect(render({ recipients: [MEI, later], signingOrder: "PARALLEL" })).not.toContain("after others");
    expect(render({ recipients: [{ ...MEI, signingOrder: 1 }, later], signingOrder: "SEQUENTIAL" })).toContain("Arun Nair after others");
  });

  it("tells the row's actions when the signer's email did not arrive, until they open the link", () => {
    const failed = { action: "EMAIL_FAILED", recipientId: "r1", mail: "invite" };
    expect(render()).not.toContain("copy first");
    expect(render({ events: [failed] })).toContain("copy first");
    expect(render({ events: [{ ...failed, notEmailed: true }] })).toContain("copy first");
    expect(render({ events: [failed, { action: "CONSENTED", recipientId: "r1" }] })).not.toContain("copy first");
    const opened = { ...MEI, viewedAt: new Date("2026-12-02T03:00:00Z") };
    expect(render({ recipients: [opened], events: [{ ...failed, notEmailed: true }] })).not.toContain("copy first");
  });
});
