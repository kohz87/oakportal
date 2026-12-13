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
const cc = [{ id: "c1", name: "Accounts", email: "accounts@kopi.example" }];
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

  it("has no certificate switch: one line says the signed documents carry it and who gets them", () => {
    const html = renderToStaticMarkup(<CompletionCard delivery={delivery} copyTo={cc} folder="" sharePointOn={false} onChange={() => {}} />);
    expect(html).not.toMatch(/<b>[^<]*certificate/i);
    expect(html).toContain("Signed documents, with the certificate of completion at the end, are attached for signers, people in CC and you.");
    expect(html).toContain("Files too large to attach are sent as download links.");
    expect(html).toContain("Send each signer their signed copies");
  });

  it("lists only the people whose copy is switched on, and always the sender", () => {
    const line = (patch: Partial<WizardDelivery>, copyTo = cc) =>
      renderToStaticMarkup(<CompletionCard delivery={{ ...delivery, ...patch }} copyTo={copyTo} folder="" sharePointOn={false} onChange={() => {}} />);
    expect(line({ copyCcOnCompletion: false })).toContain("are attached for signers and you.");
    expect(line({ notifySignersOnCompletion: false })).toContain("are attached for people in CC and you.");
    expect(line({ notifySignersOnCompletion: false, copyCcOnCompletion: false })).toContain("are attached for you.");
    expect(line({}, [])).toContain("are attached for signers and you.");
    expect(line({}, [])).toContain("Nobody is in CC. Add people on the Signers and CC step.");
  });

  it("calls the delivery Manual link and says it gets no reminder emails", () => {
    expect(method({})).toContain("Manual link");
    const summary = (patch: Partial<WizardDelivery>) =>
      renderToStaticMarkup(<ReviewSummaryCard state={{ ...state, delivery: { ...delivery, ...patch } }} sharePointOn={false} />);
    expect(summary({ remindersOn: false })).toContain("Off: none are sent automatically");
    expect(summary({ remindersOn: true })).toContain("None: a manual link gets no reminder emails");
    expect(summary({})).toContain("Manual link");
    expect(renderToStaticMarkup(<RemindersCard delivery={delivery} onChange={() => {}} />)).toContain("Manual link: no reminder emails are sent.");
  });

  const signerRows = (signer: object, extra: Partial<WizardDelivery>) =>
    renderToStaticMarkup(
      <ReviewSignersCard
        state={{ ...state, signers: [{ id: "r1", role: "Director", group: "A", ...signer }], delivery: { ...delivery, ...extra } } as unknown as typeof state}
        problems={[]}
        onFix={() => {}}
      />,
    );

  it("gives each signer one row: name and field count, with no address or delivery text", () => {
    const html = signerRows({ name: "Arun Nair", email: "arun@kopi.example" }, {});
    expect(html).toContain("Arun Nair</span> – 0 fields");
    expect(html).not.toContain("arun@kopi.example");
    expect(html).not.toContain("link you share");
  });

  it("says what a signer lacks, or Ready", () => {
    expect(signerRows({ name: "Mei Ling", email: "" }, {})).toContain("Needs a signature field");
    const ready = renderToStaticMarkup(
      <ReviewSignersCard
        state={{ ...state, signers: [{ id: "r1", name: "Mei Ling", email: "", role: "", group: "A" }], fields: [{ key: "1", documentId: "d1", page: 1, signerId: "r1", kind: "SIGNATURE", rect: { x: 0, y: 0, width: 0.2, height: 0.1 }, required: true, label: "" }] } as unknown as typeof state}
        problems={[]}
        onFix={() => {}}
      />,
    );
    expect(ready).toContain("1 field");
    expect(ready).toContain("Ready");
    expect(ready).not.toContain("Needs");
  });

  it("says in the subject how many more documents there are", () => {
    const subject = (...names: string[]) =>
      defaultWording({ documents: names.map((name) => ({ name })) as unknown as typeof state.documents, companyName: "Kopi Pte Ltd" }).subject;
    expect(subject("Transfer.pdf")).toBe("Please sign: Transfer - Kopi Pte Ltd");
    expect(subject("Transfer.pdf", "Resolution.pdf")).toBe("Please sign: Transfer and 1 more - Kopi Pte Ltd");
    expect(subject("Transfer.pdf", "Resolution.pdf", "Minutes.pdf")).toBe("Please sign: Transfer and 2 more - Kopi Pte Ltd");
  });

  it("starts the message with no firm name of its own", () => {
    expect(defaultWording({ documents: [], companyName: null }).message).not.toContain("Oaktree");
  });
});
