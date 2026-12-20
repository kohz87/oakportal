// Made-up responses for "ZZ UX TEST Info and text". Names and emails are invented and use example.com.
import type { UxResponse } from "./ux-form-types";

export const INFO_RESPONSES: UxResponse[] = [
  {
    name: "Test Person One", email: "test.person.one@example.com", daysAgo: 2, reviewStatus: "new", locale: "en", tags: ["priority", "call-back"],
    answers: {
      carry_on: "Yes", full_name: "Test Person One", contact_email: "test.person.one@example.com", visits_count: "3", field_25: "Q1", field_66: "Made-up text",
      field_75: "More made-up text", long_notes: "Made-up notes for row one.", hidden_source: "ux-test",
      conditional_note: "Made-up conditional note", group_note: "Made-up group note",
    },
    aiReview: "warning",
  },
  {
    name: "Test Person Two", email: "test.person.two@example.com", daysAgo: 5, reviewStatus: "reviewed", locale: "en",
    answers: {
      carry_on: "Yes", full_name: "Test Person Two", contact_email: "test.person.two@example.com", visits_count: "1", field_25: "Q2", field_66: "Made-up text two",
      field_75: "More made-up text two", long_notes: "Made-up notes for row two.", hidden_source: "ux-test",
    },
    aiReview: "resolved",
  },
  {
    name: "Test Person Three", email: "test.person.three@example.com", daysAgo: 11, reviewStatus: "needs_follow_up", locale: "zh",
    answers: {
      carry_on: "Yes", full_name: "Test Person Three", contact_email: "test.person.three@example.com", visits_count: "7", field_25: "Q3", field_66: "Made-up text three",
      field_75: "More made-up text three", long_notes: "Made-up notes for row three.", hidden_source: "ux-test",
    },
    aiReview: "clear",
  },
  {
    name: "Test Person Four", email: "test.person.four@example.com", daysAgo: 19, reviewStatus: "archived", locale: "en", tags: ["old-form"],
    answers: {
      carry_on: "Yes", full_name: "Test Person Four", contact_email: "test.person.four@example.com", visits_count: "0", field_25: "Q4", field_66: "Made-up text four",
      field_75: "More made-up text four", long_notes: "Made-up notes for row four.", hidden_source: "ux-test",
      group_note: "Made-up group note four",
    },
  },
  {
    name: "Test Person Five", email: "test.person.five@example.com", daysAgo: 33, reviewStatus: "new", locale: "en",
    answers: {
      carry_on: "Yes", full_name: "Test Person Five", contact_email: "test.person.five@example.com", visits_count: "3", field_25: "Q1", field_66: "Made-up text five",
      field_75: "More made-up text five", long_notes: "Made-up notes for row five.", hidden_source: "ux-test",
      conditional_note: "Made-up conditional note five",
    },
  },
  {
    name: "Test Person Six", email: "test.person.six@example.com", daysAgo: 47, reviewStatus: "reviewed", locale: "ms",
    answers: {
      carry_on: "Yes", full_name: "Test Person Six", contact_email: "test.person.six@example.com", visits_count: "12", field_25: "Q2", field_66: "Made-up text six",
      field_75: "More made-up text six", long_notes: "Made-up notes for row six.", hidden_source: "ux-test",
    },
  },
];
