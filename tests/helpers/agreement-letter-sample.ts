import { wordSample } from "./word-sample";

export type LetterSampleOptions = {
  // How the fee slot is laid out: charges in rows of their own, as lines inside the service's row, or no layout at all.
  fees?: "chargeRows" | "chargeLines" | "standard";
  companies?: "lines" | "standard";
  servicesOnNewPage?: boolean;
};

const NUMBERING = '<w:numbering NS><w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="1"/></w:num></w:numbering>';

// A made-up engagement letter in Word with every kind of control a real one has: the firm's and the clients' signatures, the services, the fee table
// with company, service and charge rows, the authorised representatives in a table with specimens, and the list of companies.
export async function agreementLetterSample({ fees = "chargeRows", companies = "lines", servicesOnNewPage = true }: LetterSampleOptions = {}): Promise<Uint8Array> {
  const W = wordSample();
  const blank = W.p("");
  const signing = (tag: string, lines: string[]) => blank.repeat(4) + W.control("oakdoc.signature.v1." + tag, blank) + lines.map((line) => W.p(line)).join("");
  const agreementDate = W.field("agreement.agreementDate", "Agreement date");

  const amountCell = (content: string) => W.p(content);
  const charges = { description: W.field("agreement.feeTable.chargeDescription"), amount: W.field("agreement.feeTable.chargeAmount") };
  const chargeRow = fees === "chargeRows" ? W.control("agreement.feeTable.chargeRow", W.row([W.p(charges.description), W.p(charges.amount)])) : "";
  const inside = fees === "chargeLines";
  const service = W.control(
    "agreement.feeTable.sowRow",
    W.row([
      W.p(W.run("ZZ Work: ") + W.field("agreement.feeTable.sowName") + W.run(".")) + (inside ? W.p(W.run("ZZ - ") + charges.description) : ""),
      amountCell(W.field("agreement.feeTable.sowAmount")) + (inside ? W.p(charges.amount) : ""),
    ]) + chargeRow,
  );
  const company = W.control("agreement.feeTable.company", W.row([blank, blank]) + W.row([W.p(W.field("agreement.feeTable.companyName", "Company", "<w:b/><w:u w:val=\"single\"/>") + W.run(":", "<w:b/>")), blank]) + service);
  const feeTable = fees === "standard" ? W.text("[Fee table]") : W.table([W.row([W.text("ZZ Statement of work"), W.text("ZZ Amount")], "<w:tblHeader/>"), company, W.row([blank, blank])]);
  const companyLine = companies === "standard" ? W.text("[Companies]") : W.p(W.field("agreement.entityAppendix.name") + W.run(" (ZZ UEN: ") + W.field("agreement.entityAppendix.uen") + W.run(")"), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>');

  const body = [
    W.p(W.field("company.name")),
    W.text("ZZ Dear client"),
    W.text("ZZ For the firm"),
    signing("provider", [W.field("system.preparerName"), W.run("ZZ Partner"), agreementDate]),
    W.text("ZZ Accepted by the client"),
    W.repeat("repeat.signers", signing("client-acceptance", [W.field("signer.name"), W.field("signer.role"), agreementDate])),
    W.p(W.run("ZZ The work starts on ") + W.field("agreement.effectiveDate") + W.run("."), "<w:pageBreakBefore/>"),
    W.control("agreement.serviceSections", W.p(W.run("[Services]"), servicesOnNewPage ? '<w:pageBreakBefore/><w:jc w:val="both"/>' : "")),
    W.p(W.run("ZZ Fees"), "<w:pageBreakBefore/>"),
    W.control("agreement.feeTable", feeTable),
    W.text("ZZ Fees are billed as agreed."),
    W.table([
      W.row([W.text("ZZ Name"), W.text("ZZ Role"), W.text("ZZ Contact"), W.text("ZZ Specimen")], "<w:tblHeader/>"),
      W.repeat(
        "repeat.authorisedRepresentatives",
        W.row([
          W.p(W.field("authorisedRepresentative.name")),
          W.p(W.field("authorisedRepresentative.role")),
          W.p(W.field("authorisedRepresentative.email") + W.field("authorisedRepresentative.phoneAfterEmail")),
          W.control("oakdoc.signature.v1.authorised-representative-specimen", blank),
        ]),
      ),
    ]),
    W.p(W.run("ZZ The term is ") + W.field("agreement.term") + W.run(".")),
    W.p(W.run("ZZ Note: ") + W.field("custom.letter_note")),
    signing("provider", [W.field("system.preparerName")]),
    W.repeat("repeat.signers", signing("sow-client", [W.field("signer.name"), W.field("signer.role")])),
    W.p(W.run("ZZ Companies covered"), "<w:pageBreakBefore/>"),
    W.control("agreement.entityAppendix", companyLine),
  ].join("");
  return W.file(body, {}, { "word/numbering.xml": NUMBERING });
}
