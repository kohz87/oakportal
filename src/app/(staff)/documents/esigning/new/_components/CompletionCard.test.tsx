import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { WizardDelivery } from "../_lib/wizard-types";
import { initialWizardState } from "../_lib/initial-wizard-state";
import { CompletionCard } from "./CompletionCard";

const delivery: WizardDelivery = initialWizardState(null, null, []).delivery;
const destination = { company: "ZZ UX TEST Co", crumbs: ["Clients", "Signed documents", "2026"], linked: true };

function html(sharePointOn: boolean, copyTo: { id: string; name: string; email: string }[] = []) {
  return renderToStaticMarkup(<CompletionCard delivery={delivery} copyTo={copyTo} destination={destination} sharePointOn={sharePointOn} senderMailed linksOn onChange={() => undefined} cc={<i>CCLIST</i>} />);
}

describe("CompletionCard", () => {
  it("has the title, the sub-line and both section labels in order, ending with the vault line", () => {
    const out = html(true);
    const order = ["When everyone has signed", "Manage delivery and filing of completed documents.", "Email delivery", "Signed copies include the certificate of completion.", "Document filing", "A copy is always kept in the document vault."].map((text) => out.indexOf(text));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((x, y) => x - y)).toEqual(order);
  });

  it("shows the destination when SharePoint is on, and the reason without it when it is off", () => {
    expect(html(true)).toContain("Filing destination");
    const off = html(false);
    expect(off).not.toContain("Filing destination");
    expect(off).toContain("Not available: SharePoint is switched off");
  });

  it("keeps none of the old wording", () => {
    const out = html(true);
    for (const old of ["Send each signer their signed copies", "Also file the signed copies", "Nobody is in CC yet"]) expect(out).not.toContain(old);
  });

  it("shows the CC panel when the switch is on, and when it is off only if people are listed", () => {
    expect(html(true)).toContain("CCLIST");
    const off = (copyTo: { id: string; name: string; email: string }[]) =>
      renderToStaticMarkup(<CompletionCard delivery={{ ...delivery, copyCcOnCompletion: false }} copyTo={copyTo} destination={destination} sharePointOn senderMailed linksOn onChange={() => undefined} cc={<i>CCLIST</i>} />);
    expect(off([])).not.toContain("CCLIST");
    expect(off([{ id: "c1", name: "ZZ UX TEST A", email: "a@example.com" }])).toContain("CCLIST");
  });
});
