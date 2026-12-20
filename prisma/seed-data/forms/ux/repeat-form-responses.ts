// Made-up responses for "ZZ UX TEST Repeat and uploads". Repeat answers are per-key arrays with one entry per row, as
// Oakcloud stored them. The upload is set by the seed, which stores the tiny PNG and then writes the answer as [fileId].
import type { UxResponse } from "./ux-form-types";

export const REPEAT_RESPONSES: UxResponse[] = [
  {
    name: "Test Person One", email: "test.person.one@example.com", daysAgo: 3, reviewStatus: "new", locale: "en", tags: ["two-holders"],
    answers: {
      share_name: ["Test Holder A", "Test Holder B"], share_pct: ["60", "40"], share_kind: ["Individual", "Individual"],
      share_role: ["Director", "Shareholder"], share_id: ["holder-1", "holder-2"], sign_person: "holder-1",
      class_holdings: [{ shareClass: "ORDINARY", shares: "600" }, { shareClass: "PREFERENCE", shares: "100" }],
      extra_positions: [{ role: "Director", date: "2026-01-15", toRemove: false }],
    },
    upload: { fieldKey: "upload_doc", name: "ux-supporting-document.png" },
  },
  {
    name: "Test Person Two", email: "test.person.two@example.com", daysAgo: 8, reviewStatus: "reviewed", locale: "en",
    answers: {
      share_name: ["Test Holder C"], share_pct: ["100"], share_kind: ["Individual"], share_role: ["Shareholder"], share_id: ["holder-3"],
      sign_person: "holder-3", class_holdings: [{ shareClass: "ORDINARY", shares: "1000" }],
    },
    aiReview: "warning",
  },
  {
    name: "Test Person Three", email: "test.person.three@example.com", daysAgo: 14, reviewStatus: "needs_follow_up", locale: "en",
    answers: {
      share_name: ["Test Holder D", "Test Holder E", "Test Holder F"], share_pct: ["50", "25", "25"],
      share_kind: ["Individual", "Individual", "Corporate"], share_role: ["Director", "Member", "Member"],
      share_id: ["holder-4", "holder-5", "holder-6"], sign_person: "holder-5",
      class_holdings: [{ shareClass: "ORDINARY", shares: "500" }],
    },
    aiReview: "resolved",
  },
  {
    name: "Test Person Four", email: "test.person.four@example.com", daysAgo: 22, reviewStatus: "new", locale: "zh",
    answers: {
      share_name: ["Test Holder G"], share_pct: ["100"], share_kind: ["Individual"], share_role: ["Director"], share_id: ["holder-7"],
      sign_person: "holder-7", extra_positions: [{ role: "Secretary", date: "2025-07-01", toRemove: true }],
    },
  },
  {
    name: "Test Person Five", email: "test.person.five@example.com", daysAgo: 36, reviewStatus: "archived", locale: "en",
    answers: {
      share_name: ["Test Holder H", "Test Holder I"], share_pct: ["70", "30"], share_kind: ["Individual", "Individual"],
      share_role: ["Shareholder", "Shareholder"], share_id: ["holder-8", "holder-9"], sign_person: "holder-8",
      class_holdings: [{ shareClass: "ORDINARY", shares: "700" }],
    },
    aiReview: "clear",
  },
  {
    name: "Test Person Six", email: "test.person.six@example.com", daysAgo: 52, reviewStatus: "reviewed", locale: "en",
    answers: {
      share_name: ["Test Holder J"], share_pct: ["100"], share_kind: ["Individual"], share_role: ["Director"], share_id: ["holder-10"],
      sign_person: "holder-10",
    },
  },
];
