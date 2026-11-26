import type { TiptapNode } from "../../../src/lib/templates/tiptap-types";

// Made-up engagement letter. Uses the catalogue placeholders, a typed fee ("engagement.fee") and two partials.
export const ENGAGEMENT_LETTER_DOC: TiptapNode = {
  type: "doc",
  content: [
    {type:"paragraph",content:[{type:"text",text:"{{today}}"}]},
    {type:"paragraph",content:[{type:"text",text:"The Board of Directors"}]},
    {type:"paragraph",content:[{type:"text",text:"{{company.name}} (UEN {{company.uen}})",marks:[{type:"bold"}]}]},
    {type:"paragraph",content:[{type:"text",text:"{{company.registeredAddress}}"}]},
    {type:"heading",attrs:{level:2},content:[{type:"text",text:"Engagement for corporate secretarial and accounting services"}]},
    {type:"paragraph",content:[{type:"text",text:"Dear {{contact.name}},"}]},
    {type:"paragraph",content:[{type:"text",text:"Thank you for appointing {{firm.name}} to act for {{company.name}}, a {{company.entityType}} with a paid-up capital of {{company.paidUpCapital}} and a financial year ending {{company.financialYearEnd}}."}]},
    {type:"paragraph",content:[{type:"text",text:"We will keep the statutory registers, prepare the annual general meeting and annual return filings, and support the company with its accounting and tax deadlines for the year."}]},
    {type:"paragraph",content:[{type:"text",text:"Our annual fee for these services is {{engagement.fee}}, invoiced in two instalments. Please contact us on {{contact.phone}} or write to {{contact.email}} if anything here needs to change."}]},
    {type:"paragraph",content:[{type:"text",text:"{{> confidentiality}}"}]},
    {type:"paragraph",content:[{type:"text",text:"{{> sign-off}}"}]},
  ],
};
