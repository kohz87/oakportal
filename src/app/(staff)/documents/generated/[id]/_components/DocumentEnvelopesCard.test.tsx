import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentEnvelopesCard } from "./DocumentEnvelopesCard";

describe("the e-signing card with no envelopes", () => {
  it("spells finalised as the rest of the app does", () => {
    const html = renderToStaticMarkup(<DocumentEnvelopesCard status="DRAFT" envelopes={[]} />);
    expect(html).toContain("Send this document for signing once it is finalised.");
    expect(html).not.toMatch(/finaliz/i);
  });

  // Regression: a finalised document said "once it is finalised" too.
  it("says of a finalised document that it can go now, and of an archived one what comes first", () => {
    expect(renderToStaticMarkup(<DocumentEnvelopesCard status="FINALIZED" envelopes={[]} />)).toContain("It can be sent for signing now.");
    expect(renderToStaticMarkup(<DocumentEnvelopesCard status="ARCHIVED" envelopes={[]} />)).toContain("Unarchive it");
  });
});

// GH13: the card named only the other document of the envelope, and said nothing of its not being sent.
describe("an envelope this document is in", () => {
  const envelope = { id: "e1", title: "ZZ Letter", status: "DRAFT", createdAt: new Date("2026-12-27T04:00:00Z"), completedAt: null, documents: [{ id: "d1", name: "ZZ Letter", isThis: false }, { id: "d2", name: "ZZ Consent", isThis: true }] };
  const text = (html: string) => html.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");

  it("names every document in it, marks this one, and says that a draft is not sent", () => {
    const html = renderToStaticMarkup(<DocumentEnvelopesCard status="FINALIZED" envelopes={[envelope]} draft={{ id: "e1", href: "/zz-continue" }} />);
    expect(text(html)).toContain("|Draft, not sent|ZZ Letter|ZZ Consent| (this document)|");
    expect(html).toContain('href="/zz-continue"');
  });

  it("opens the envelope's own page when it is no draft, or the person may not change it", () => {
    for (const status of ["DRAFT", "SENT"]) expect(renderToStaticMarkup(<DocumentEnvelopesCard status="FINALIZED" envelopes={[{ ...envelope, status }]} />)).toContain('href="/documents/esigning/e1"');
    expect(renderToStaticMarkup(<DocumentEnvelopesCard status="FINALIZED" envelopes={[{ ...envelope, status: "SENT" }]} />)).not.toContain("not sent");
  });
});
