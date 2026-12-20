// Made-up responses for "ZZ UX TEST Choices". The one name check is keyed by its field key, in Oakcloud's result shape.
import type { UxResponse } from "./ux-form-types";

const NAME_CHECK = {
  company_name: {
    name: "ZZ Made Up Test Company",
    available: false,
    assessment: "SIMILAR_WARNING",
    checkedAt: "2026-12-01T09:00:00.000Z",
    dataAsOf: "2026-11-30",
    records: [{ uen: "ZZUXTEST0001", entityName: "ZZ Made Up Test Co", entityStatus: "Made-up status", matchType: "SIMILAR_WARNING" }],
    reasonCodes: ["CURATED_LEXICAL_FAMILY_MATCH"],
    source: "client",
  },
};

export const CHOICES_RESPONSES: UxResponse[] = [
  {
    name: "Test Person One", email: "test.person.one@example.com", daysAgo: 1, reviewStatus: "new", locale: "en", tags: ["name-check"],
    answers: {
      entity_type: "Company", services_wanted: ["Accounting", "Tax", "Payroll"], follow_up: [{ value: "Visit", detailText: "", children: ["Morning"] }, "Call"], country_pick: "Singapore", reason_pick: "Enquiry",
      company_name: "ZZ Made Up Test Company", contact_pref: "Email", company_detail: "Made-up company detail",
    },
    metadata: { nameCheckResults: NAME_CHECK },
  },
  {
    name: "Test Person Two", email: "test.person.two@example.com", daysAgo: 4, reviewStatus: "reviewed", locale: "en",
    answers: {
      entity_type: { value: "Other", detailText: "Made-up detail text" }, services_wanted: ["Tax", "Accounting"], country_pick: "Japan",
      reason_pick: "Complaint", company_name: "ZZ Made Up Test Two", contact_pref: "Phone",
      details_when_other: "Made-up other details", company_detail: "Made-up complaint detail",
    },
    aiReview: "warning",
  },
  {
    name: "Test Person Three", email: "test.person.three@example.com", daysAgo: 9, reviewStatus: "needs_follow_up", locale: "en",
    answers: {
      entity_type: "Partnership", services_wanted: ["Accounting", "Tax"], country_pick: "Malaysia", reason_pick: "Enquiry",
      company_name: "ZZ Made Up Test Three", contact_pref: "Email",
    },
  },
  {
    name: "Test Person Four", email: "test.person.four@example.com", daysAgo: 16, reviewStatus: "new", locale: "zh", tags: ["call-back", "vip"],
    answers: {
      entity_type: "Trust", services_wanted: ["Company secretary", "Accounting", "Tax"], follow_up: [{ value: "Visit", detailText: "", children: ["Afternoon"] }], country_pick: "Singapore", reason_pick: "Enquiry",
      company_name: "ZZ Made Up Test Four", contact_pref: "Phone",
    },
    aiReview: "resolved",
  },
  {
    name: "Test Person Five", email: "test.person.five@example.com", daysAgo: 27, reviewStatus: "archived", locale: "en",
    answers: {
      entity_type: { value: "Other", detailText: "Made-up other detail five" }, services_wanted: ["Tax", "Accounting"], country_pick: "Japan",
      reason_pick: "Enquiry", company_name: "ZZ Made Up Test Five", contact_pref: "Email", details_when_other: "Made-up five",
    },
  },
  {
    name: "Test Person Six", email: "test.person.six@example.com", daysAgo: 41, reviewStatus: "reviewed", locale: "en",
    answers: {
      entity_type: "Company", services_wanted: ["Accounting", "Tax"], country_pick: "Malaysia", reason_pick: "Complaint",
      company_name: "ZZ Made Up Test Six", contact_pref: "Phone", company_detail: "Made-up detail six",
    },
    aiReview: "clear",
  },
  {
    name: "Test Person Seven", email: "test.person.seven@example.com", daysAgo: 58, reviewStatus: "new", locale: "en",
    answers: {
      entity_type: "Partnership", services_wanted: ["Accounting", "Tax"], country_pick: "Singapore", reason_pick: "Enquiry",
      company_name: "ZZ Made Up Test Seven", contact_pref: "Email",
    },
  },
];
