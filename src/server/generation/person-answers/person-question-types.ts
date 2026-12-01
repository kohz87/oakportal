import type { OakDocPersonField } from "@/lib/templates/oak-doc/person-field-types";

// One company's people in a section the template asks per-person questions about.
export type PersonQuestionCompany = { companyId: string; companyName: string; people: { key: string; name: string }[] };

// A section of people (directors, a named contacts list) with the questions asked of each person in it, for every chosen company.
export type PersonQuestionSection = { section: string; label: string; fields: OakDocPersonField[]; companies: PersonQuestionCompany[] };
