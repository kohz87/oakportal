import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";
import type { Party, PartyRule } from "@/lib/templates/party/party-types";

// Who can be picked in one company: its officers and its shareholders (a contacts list also searches any contact).
export type PersonQuestionCompany = { companyId: string; companyName: string; officers: Party[]; shareholders: Party[] };

// A template that uses a list, in which of its sections (null: always, as in a Word template), and what it asks itself about each person there.
export type PersonListUse = { templateId: string; sections: string[] | null; fields: OakDocPersonField[] };

// A list or single picker the chosen templates ask people for, with the questions any of them asks of each person in it (listsOfTemplate: those of one), for every chosen company.
export type PersonQuestionSection = { section: string; label: string; rule: PartyRule; fields: OakDocPersonField[]; companies: PersonQuestionCompany[]; usedBy: PersonListUse[] };
