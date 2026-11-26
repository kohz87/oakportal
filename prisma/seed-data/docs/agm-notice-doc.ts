import type { TiptapNode } from "../../../src/lib/templates/tiptap-types";

// Made-up notice of annual general meeting, with a repeat block over the shareholders and typed meeting details.
export const AGM_NOTICE_DOC: TiptapNode = {
  type: "doc",
  content: [
    {type:"paragraph",attrs:{textAlign:"center"},content:[{type:"text",text:"NOTICE OF ANNUAL GENERAL MEETING",marks:[{type:"bold"}]}]},
    {type:"paragraph",attrs:{textAlign:"center"},content:[{type:"text",text:"{{company.name}} (UEN {{company.uen}})"}]},
    {type:"paragraph",content:[{type:"text",text:"NOTICE IS HEREBY GIVEN that the annual general meeting of {{company.name}} will be held at {{meeting.venue}} on {{meeting.date}} at {{meeting.time}}."}]},
    {type:"heading",attrs:{level:3},content:[{type:"text",text:"Agenda"}]},
    {type:"paragraph",content:[{type:"text",text:"1. To receive and adopt the directors' statement and the financial statements for the year ended {{company.financialYearEnd}}."}]},
    {type:"paragraph",content:[{type:"text",text:"2. To re-elect the directors retiring by rotation."}]},
    {type:"paragraph",content:[{type:"text",text:"3. To approve the appointment of the auditors and fix their remuneration."}]},
    {type:"heading",attrs:{level:3},content:[{type:"text",text:"Sent to the shareholders"}]},
    {type:"paragraph",content:[{type:"text",text:"{{#each shareholders as shareholder}}"}]},
    {type:"paragraph",content:[{type:"text",text:"{{shareholder.name}}: {{shareholder.shares}} {{shareholder.shareClass}} shares ({{shareholder.percentage}})"}]},
    {type:"paragraph",content:[{type:"text",text:"{{/each}}"}]},
    {type:"paragraph",content:[{type:"text",text:"By order of the Board"}]},
    {type:"paragraph",content:[{type:"text",text:"{{firm.name}}, company secretary",marks:[{type:"bold"}]}]},
    {type:"paragraph",content:[{type:"text",text:"{{today}}"}]},
  ],
};
