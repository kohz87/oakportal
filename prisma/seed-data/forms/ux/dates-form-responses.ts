// Made-up responses for "ZZ UX TEST Dates phone and time". Phone numbers and times are invented.
import type { UxResponse } from "./ux-form-types";

export const DATES_RESPONSES: UxResponse[] = [
  {
    name: "Test Person One", email: "test.person.one@example.com", daysAgo: 6, reviewStatus: "new", locale: "en", tags: ["urgent"],
    answers: {
      urgent_request: "Yes", booking_date: "2027-01-15", close_date: "2027-01-16", review_date: "2027-02-16", fixed_range_date: "2027-03-01",
      today_date: "2026-12-14", phone_number: "+60 12 555 0101", alt_phone: "+65 6555 0102", meeting_time: { time: "09:30", timezone: "Asia/Singapore" },
      greeting: "Hello",
    },
    aiReview: "warning",
  },
  {
    name: "Test Person Two", email: "test.person.two@example.com", daysAgo: 13, reviewStatus: "reviewed", locale: "en",
    answers: {
      urgent_request: "No", booking_date: "2027-02-10", close_date: "2027-04-11", review_date: "2027-05-11", fixed_range_date: "2027-03-20",
      today_date: "2026-12-07", phone_number: "+60 16 555 0103", meeting_time: { time: "14:15", timezone: "Asia/Tokyo" }, greeting: "Good morning",
    },
  },
  {
    name: "Test Person Three", email: "test.person.three@example.com", daysAgo: 21, reviewStatus: "needs_follow_up", locale: "en",
    answers: {
      urgent_request: "No", booking_date: "2027-03-05", close_date: "2027-04-04", review_date: "2027-05-04", fixed_range_date: "2027-03-05",
      today_date: "2026-11-29", phone_number: "+60 17 555 0104", alt_phone: "+60 3 5555 0105", meeting_time: { time: "11:00", timezone: "Asia/Singapore" },
      greeting: "Hi",
    },
    aiReview: "resolved",
  },
  {
    name: "Test Person Four", email: "test.person.four@example.com", daysAgo: 30, reviewStatus: "new", locale: "zh",
    answers: {
      urgent_request: "Yes", booking_date: "2027-01-08", close_date: "2027-01-09", review_date: "2027-02-09", fixed_range_date: "2027-01-08",
      today_date: "2026-11-20", phone_number: "+65 8555 0106", meeting_time: { time: "16:45", timezone: "Asia/Tokyo" }, greeting: "Hello",
    },
    aiReview: "clear",
  },
  {
    name: "Test Person Five", email: "test.person.five@example.com", daysAgo: 44, reviewStatus: "archived", locale: "en",
    answers: {
      urgent_request: "No", booking_date: "2027-06-01", close_date: "2027-07-31", review_date: "2027-08-31", fixed_range_date: "2027-06-01",
      today_date: "2026-10-07", phone_number: "+60 12 555 0107", alt_phone: "+65 6555 0108",
      meeting_time: { time: "09:00", timezone: "Asia/Singapore" }, greeting: "Dear team",
    },
  },
  {
    name: "Test Person Six", email: "test.person.six@example.com", daysAgo: 58, reviewStatus: "reviewed", locale: "en",
    answers: {
      urgent_request: "No", booking_date: "2027-07-12", close_date: "2027-09-10", review_date: "2027-10-10", fixed_range_date: "2027-07-12",
      today_date: "2026-10-23", phone_number: "+60 19 555 0109", meeting_time: { time: "13:30", timezone: "Asia/Singapore" }, greeting: "Hello",
    },
  },
];
