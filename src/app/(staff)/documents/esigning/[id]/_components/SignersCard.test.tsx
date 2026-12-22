import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ScrollBoxProps } from "@/components/ui/ScrollBox";
import { fitTable } from "@/components/ui/fit-table";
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
// The table box is drawn as it is, keeping what it was told about the columns.
const box = vi.hoisted(() => ({ props: null as unknown }));
vi.mock("@/components/ui/ScrollBox", () => ({
  ScrollBox: (props: ScrollBoxProps) => {
    box.props = props;
    return <div>{props.children}</div>;
  },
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
    expect(html.replace(/<wbr\/>|<\/?span[^>]*>/g, "")).toContain("mei.ling@kopi.example");
    expect(html).toContain("<span>mei</span><wbr/><span>.ling@</span><wbr/><span>kopi</span><wbr/><span>.example</span>");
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

  it("keeps the usual cell padding at the card's edges, and none of it on a phone card", () => {
    expect(render()).toContain('class="card esg-signers"');
    const css = readFileSync("src/styles/esigning-envelope.css", "utf8");
    expect(css).not.toMatch(/(first|last)-child\s*\{\s*padding-(left|right):\s*0/);
    expect(css).toContain(".esg-signers table.t td { padding-inline: 0; }");
  });

  it("keeps the email and the other columns on one line, never clipped", () => {
    const html = render();
    expect(html).toContain('class="t cols-fixed"');
    for (const key of ["name", "email", "status", "viewed", "signed"]) {
      expect(html).toMatch(new RegExp(`<td [^>]*class="(?:w-nowrap )?fx"[^>]*data-col="${key}"`));
    }
  });

  it("lets a long name, and the line saying what holds a signer up, wrap", () => {
    expect(readFileSync("src/styles/esigning-envelope.css", "utf8")).toContain('.esg-signers table.t.cols-fixed td[data-col="name"] { white-space: normal; }');
  });

  it("tightens the cells and lets the two times break below 1440px, so a smaller desktop fits its columns", () => {
    const css = readFileSync("src/styles/esigning-envelope.css", "utf8");
    const block = css.match(/@media \(min-width:768px\) and \(max-width:1439\.98px\) \{([\s\S]*?)\n\}/)?.[1] ?? "";
    expect(block).toContain(".esg-signers table.t th, .esg-signers table.t td { padding-inline: 8px; }");
    expect(block).toMatch(/data-col="viewed"\], [^{]*data-col="signed"\] \{ white-space: normal; \}/);
    // The phone's cards come later in the file, so their zero padding still wins on a low screen.
    expect(css.indexOf("padding-inline: 8px")).toBeLessThan(css.indexOf(".esg-signers table.t td { padding-inline: 0; }"));
    expect(render()).toMatch(/<th [^>]*style="[^"]*:9rem[^"]*"[^>]*data-col="name"/);
  });

  it("makes room under the table while a row's menu is open, so a table that scrolls does not cut the menu off", () => {
    const css = readFileSync("src/styles/esigning-envelope.css", "utf8");
    expect(css).toMatch(
      /@media \(min-width:768px\) and \(min-height:561px\),\(min-width:901px\) \{\s*\.esg-signers \.t-scroll\[data-over\]:has\(td\.act \[aria-expanded="true"\]\) \{ padding-bottom: 220px; \}\s*\}/,
    );
  });

  it("never hides a column, so there is no Showing all columns line and no Fit to width button", () => {
    render();
    const { columns, extraPx } = box.props as ScrollBoxProps;
    for (const width of [320, 700, 1000]) {
      expect(fitTable({ width, columns, extraPx, showAll: false, measured: 0 }).labels).toEqual([]);
    }
  });

  it("offers to copy all links only when links are shared by hand", () => {
    expect(render({}, "SHARE_LINK")).toContain("copy all links");
    expect(render()).not.toContain("copy all links");
    expect(render({}, "SHARE_LINK", false)).not.toContain("copy all links");
  });

  it("leaves the CC people out: they are not signers", () => {
    const priya = { id: "c1", name: "Priya Raman", type: "CC", email: "priya@kopi.example" };
    const html = render({ recipients: [priya, MEI] });
    expect(html).not.toContain("Priya Raman");
    expect(html).not.toContain("priya@kopi.example");
    expect(html).not.toContain("Gets a copy when completed");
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
