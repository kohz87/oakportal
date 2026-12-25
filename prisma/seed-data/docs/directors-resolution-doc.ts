import { newSectionAttrs } from "../../../src/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "../../../src/lib/templates/tiptap-types";

// Made-up written resolution of the directors, with a list of the officers and a signature block for each director.
export const DIRECTORS_RESOLUTION_DOC: TiptapNode = {
  type: "doc",
  content: [
    {type:"paragraph",attrs:{textAlign:"center"},content:[{type:"text",text:"WRITTEN RESOLUTION OF THE DIRECTORS",marks:[{type:"bold"}]}]},
    {type:"paragraph",attrs:{textAlign:"center"},content:[{type:"text",text:"{{company.name}}"}]},
    {type:"paragraph",attrs:{textAlign:"center"},content:[{type:"text",text:"(UEN {{company.uen}})"}]},
    {type:"paragraph",attrs:{textAlign:"center"},content:[{type:"text",text:"Passed on {{today}}"}]},
    {type:"paragraph",content:[{type:"text",text:"The undersigned, being all the directors of the company for the time being, resolve as follows."}]},
    {type:"paragraph",content:[{type:"text",text:"1. That the financial statements for the financial year ended {{company.financialYearEnd}} are approved."}]},
    {type:"paragraph",content:[{type:"text",text:"2. That the registered office of the company remains at {{company.registeredAddress}}."}]},
    {type:"paragraph",content:[{type:"text",text:"3. That the annual general meeting be convened and the company secretary be authorised to give notice of it."}]},
    {type:"heading",attrs:{level:3},content:[{type:"text",text:"Directors and officers in office"}]},
    {type:"paragraph",content:[{type:"text",text:"{{#each officers as officer}}"}]},
    {type:"paragraph",content:[{type:"text",text:"{{officer.name}}, {{officer.role}} (appointed {{officer.appointmentDate}}, ID {{officer.idNumber}})"}]},
    {type:"paragraph",content:[{type:"text",text:"{{/each}}"}]},
    {type:"heading",attrs:{level:3},content:[{type:"text",text:"Signed"}]},
    // Real signature blocks, one for each director, so e-signing knows who signs where.
    {type:"oakSection",attrs:{...newSectionAttrs("sign","Signatures","on"),repeat:"directors"},content:[
      {type:"oakSignature",attrs:{role:"Director",fields:["signature","name","date"]}},
    ]},
  ],
};
