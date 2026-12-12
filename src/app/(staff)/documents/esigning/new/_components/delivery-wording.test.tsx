import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { defaultWording } from "../_lib/default-wording";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardDelivery } from "../_lib/wizard-types";
import { CompletionCard } from "./CompletionCard";
import { DeliveryMethodCard } from "./DeliveryMethodCard";
import { RemindersCard } from "./RemindersCard";
import { ReviewSignersCard } from "./ReviewSignersCard";
import { ReviewSummaryCard } from "./ReviewSummaryCard";

const state = initialWizardState(null, null);
const delivery: WizardDelivery = { ...state.delivery, method: "link", access: "link", notifySignersOnCompletion: true, copyCcOnCompletion: true };
const signers = [{ name: "Mei Ling", email: "" }, { name: "Arun Nair", email: "arun@kopi.example" }];
const method = (patch: Partial<WizardDelivery>, senderMailed = true) =>
  renderToStaticMarkup(
    <DeliveryMethodCard delivery={{ ...delivery, ...patch }} signers={signers} copyCount={0} senderMailed={senderMailed} onChange={() => {}} />,
  );

describe("delivery wording", () => {
  it("says every signer needs an address for email delivery and promises no link instead", () => {
    const html = method({ method: "email" });
    expect(html).toContain("Every signer needs an email address.");
    expect(html).toContain("No email for Mei Ling. Add it on the signers step before sending.");
    expect(html).not.toContain("link to share instead");
  });

  it("says no invitation email for shared links, and lists only the emails that still go out", () => {
    const html = method({ access: "code" });
    expect(html).toContain("No invitation email.");
    expect(html).not.toContain("Nothing is emailed");
    expect(html).toContain("One-time codes, when a signer opens their link.");
    expect(html).toContain("Signed copies to signers with an email address");
    expect(html).not.toContain("A copy to people in CC");
    expect(method({ notifySignersOnCompletion: false })).toContain("A copy to you, when everyone has signed.");
    expect(method({ notifySignersOnCompletion: false })).not.toContain("Signed copies to signers");
  });

  it("says no email goes out when there is none to list, and no copy to a sender with no usable address", () => {
    const html = method({ notifySignersOnCompletion: false }, false);
    expect(html).toContain("No email is sent to signers or people in CC.");
    expect(html).not.toContain("A copy to you");
    expect(html).not.toContain("Emails that still go out");
  });

  it("has no certificate switch: the certificate always goes with the documents", () => {
    const html = renderToStaticMarkup(<CompletionCard delivery={delivery} copyTo={[]} folder="" sharePointOn={false} onChange={() => {}} />);
    expect(html).not.toContain("certificate");
    expect(html).toContain("Send each signer their signed copies");
  });

  it("words automatic reminders exactly when they are off or cannot be sent", () => {
    const card = (patch: Partial<WizardDelivery>) => renderToStaticMarkup(<RemindersCard delivery={{ ...delivery, remindersOn: false, ...patch }} onChange={() => {}} />);
    expect(card({ method: "email" })).toContain("Off: none are sent automatically.");
    expect(card({ method: "link" })).toContain("Off. Links you share get no reminder emails.");
    const summary = (patch: Partial<WizardDelivery>) =>
      renderToStaticMarkup(<ReviewSummaryCard state={{ ...state, delivery: { ...delivery, ...patch } }} sharePointOn={false} />);
    expect(summary({ remindersOn: false })).toContain("Off: none are sent automatically");
    expect(summary({ remindersOn: true })).toContain("None: links you share get no reminder emails");
  });

  it("lists a signer whose link is shared as such, with or without an address", () => {
    const withSigner = { ...state, signers: [{ id: "r1", name: "Arun Nair", role: "Director", email: "arun@kopi.example", group: "A" }], delivery };
    const html = renderToStaticMarkup(<ReviewSignersCard state={withSigner as unknown as typeof state} />);
    expect(html).toContain("link you share");
    expect(html).not.toContain("arun@kopi.example");
  });

  it("asks for the address of a signer who has none under email delivery", () => {
    const withSigner = {
      ...state,
      signers: [{ id: "r1", name: "Mei Ling", role: "Director", email: "", group: "A" }],
      delivery: { ...delivery, method: "email" },
    };
    const html = renderToStaticMarkup(<ReviewSignersCard state={withSigner as unknown as typeof state} />);
    expect(html).toContain("No email address: add one before sending");
    expect(html).not.toContain("link you share");
  });

  it("starts the message with no firm name of its own", () => {
    expect(defaultWording({ documents: [], companyName: null }).message).not.toContain("Oaktree");
  });
});
