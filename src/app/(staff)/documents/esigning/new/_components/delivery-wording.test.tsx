import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { defaultWording } from "../_lib/default-wording";
import { initialWizardState } from "../_lib/initial-wizard-state";
import type { WizardDelivery } from "../_lib/wizard-types";
import { AccessExpiryCard } from "./AccessExpiryCard";
import { CompletionCard } from "./CompletionCard";
import { DeliveryMethodCard } from "./DeliveryMethodCard";
import { ProblemsList } from "./ProblemsList";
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

  // Regression (GI, C): "Email the signers" was offered, and the check step said "Ready to send", though email is not set up.
  it("says before sending that email is not set up, at the choice and at the check, and promises no email there", () => {
    const said = "Email is not set up here, so nothing is emailed. You get each signer’s link and send it yourself.";
    for (const choice of ["link", "email"] as const) {
      const card = renderToStaticMarkup(<DeliveryMethodCard delivery={{ ...delivery, method: choice }} signers={signers} copyCount={0} senderMailed mailOff onChange={() => {}} />);
      expect(card).toContain(said);
      // Regression (third look, C): the chosen button said "Email the signers".
      expect(card).toContain("Links you send yourself");
      for (const gone of ["Emails that still go out", "Subject", "Email the signers"]) expect(card).not.toContain(gone);
      const summary = renderToStaticMarkup(<ReviewSummaryCard state={{ ...state, delivery: { ...delivery, method: choice, remindersOn: true } }} sharePointOn={false} mailOff />);
      expect(summary).toContain("Links you send yourself");
      expect(summary).toContain("None: email is not set up here");
    }
    const check = renderToStaticMarkup(<ProblemsList problems={[]} checked mailOff />);
    expect(check).toContain(said);
    expect(check).not.toContain("Ready to send");
    expect(method({ method: "email" })).not.toContain("not set up");
    expect(method({ method: "email" })).toContain("Email the signers");
  });

  // Regression (GJ, M1 and S1): the code could be chosen, an address was asked for, and reminders and copies were promised.
  it("asks and promises nothing that needs email where it is not set up", () => {
    const emailed = { ...delivery, method: "email" as const, remindersOn: true };
    expect(renderToStaticMarkup(<DeliveryMethodCard delivery={emailed} signers={signers} copyCount={0} senderMailed mailOff onChange={() => {}} />)).not.toMatch(/needs an email address|No email for/);
    expect(renderToStaticMarkup(<RemindersCard delivery={emailed} mailOff onChange={() => {}} />)).toBe("");
    const completion = (mailOff: boolean) => renderToStaticMarkup(<CompletionCard delivery={emailed} copyTo={cc} destination={{ kind: "none" } as never} sharePointOn={false} senderMailed linksOn mailOff={mailOff} onChange={() => {}} cc="ZZ CC list" />);
    expect(completion(true)).toContain("no signed copies are emailed");
    for (const promised of ["Send signed copies to signers", "You always get a copy as the sender", "ZZ CC list"]) {
      expect(completion(true)).not.toContain(promised);
      expect(completion(false)).toContain(promised);
    }
    expect(renderToStaticMarkup(<ReviewSummaryCard state={{ ...state, copyTo: cc, delivery: emailed }} sharePointOn={false} mailOff />)).not.toContain("Accounts");
  });

  it("greys out the one-time code there, with the reason beside it, and says what to choose in a draft that has it", () => {
    const access = (choice: "link" | "code", mailOff: boolean) => renderToStaticMarkup(<AccessExpiryCard delivery={{ ...delivery, access: choice }} mailOff={mailOff} onChange={() => {}} />);
    const reason = "A one-time code goes by email, and email is not set up here.";
    expect(access("link", true)).toMatch(/<option value="code" disabled="">/);
    expect(access("link", true)).toContain(reason);
    expect(access("link", true)).not.toContain("Choose “Signing link only”");
    expect(access("code", true)).toContain(reason + " Choose “Signing link only”.");
    expect(access("code", false)).not.toMatch(/disabled=""|not set up/);
  });

  it("says no email goes out when there is none to list, and no copy to a sender with no usable address", () => {
    const html = method({ notifySignersOnCompletion: false }, false);
    expect(html).toContain("No email is sent to signers or people in CC.");
    expect(html).not.toContain("A copy to you");
    expect(html).not.toContain("Emails that still go out");
  });

  it("has no certificate switch: one line says the signed copies carry it, that large files go by link, and that the sender gets a copy", () => {
    const html = renderToStaticMarkup(<CompletionCard cc={null} delivery={delivery} copyTo={cc} destination={{ company: null, crumbs: ["Ad hoc signing", "2026"], linked: false }} sharePointOn={false} senderMailed linksOn onChange={() => {}} />);
    expect(html).not.toMatch(/<b>[^<]*certificate/i);
    expect(html).toContain("Signed copies include the certificate of completion.");
    expect(html).toContain("Large files are delivered via download links.");
    expect(html).toContain("Send signed copies to signers");
  });

  it("says how many people are in CC, or that there is nobody yet", () => {
    const line = (copyTo = cc) =>
      renderToStaticMarkup(<CompletionCard cc={null} delivery={delivery} copyTo={copyTo} destination={{ company: null, crumbs: [], linked: false }} sharePointOn={false} senderMailed linksOn onChange={() => {}} />);
    expect(line()).toContain("1 recipient");
    expect(line([])).toContain("No recipients yet");
  });

  it("calls the delivery Manual link, says on review it gets no reminder emails, and hides the Reminders card", () => {
    expect(method({})).toContain("Manual link");
    const summary = (patch: Partial<WizardDelivery>) =>
      renderToStaticMarkup(<ReviewSummaryCard state={{ ...state, delivery: { ...delivery, ...patch } }} sharePointOn={false} />);
    expect(summary({ remindersOn: false })).toContain("Off: none are sent automatically");
    expect(summary({ remindersOn: true })).toContain("None: a manual link gets no reminder emails");
    expect(summary({})).toContain("Manual link");
    expect(renderToStaticMarkup(<RemindersCard delivery={delivery} onChange={() => {}} />)).toBe("");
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
