import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FinishedPanel } from "./FinishedPanel";

describe("FinishedPanel", () => {
  // The signing page's style for a link button in a card (.phone-page .card > a.btn) centres its words: it must match this.
  it("offers Check the certificate as a button link directly in the card", () => {
    const html = renderToStaticMarkup(<FinishedPanel state="completed" certificateId="OAK-TEST-0001" />);
    expect(html).toMatch(/^<section class="card">.*<\/p><a class="btn[^"]*" href="\/verify\/OAK-TEST-0001">Check the certificate<\/a><\/section>$/);
  });
});
