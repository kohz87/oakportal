// "ZZ UX TEST Dates phone and time": date rules that depend on other answers, a phone field with a country code, a time
// and time zone field, and defaults. Date bounds are fixed or relative to an earlier date field only.
import type { UxForm } from "./ux-form-types";
import { DATES_RESPONSES } from "./dates-form-responses";

export const DATES_FORM: UxForm = {
  title: "ZZ UX TEST Dates phone and time",
  description: "Made-up form for date rules, phone numbers with a country code, time and time zone, and defaults.",
  tags: ["ux-test"],
  settings: {},
  // Stored as an import leaves it: drafts off with no saveAndContinue key, and Oakcloud's storage route for the background.
  rawSettings: {
    drafts: { enabled: false, autoDeleteDays: 14 },
    notifications: { completionRecipientEmails: ["staff.one@example.com"], attachmentMode: "attachments" },
    backgroundImageUrl: "/api/storage/zz-ux-test%2Fbackground.png",
    backgroundImageOpacity: 40,
  },
  fields: [
    {
      key: "urgent_request", type: "SINGLE_CHOICE", label: "Is this urgent?", isRequired: true, validation: { choiceLayout: "list" },
      options: [
        { value: "Yes", label: "Yes" },
        { value: "No", label: "No" },
      ],
    },
    {
      key: "booking_date", type: "SHORT_TEXT", inputType: "date", label: "Booking date", isRequired: true, layoutWidth: 50,
      validation: { minDate: "today", maxDate: "2030-12-31", defaultToday: true },
    },
    {
      key: "close_date", type: "SHORT_TEXT", inputType: "date", label: "Closing date", layoutWidth: 50,
      validation: {
        minDateFieldKey: "booking_date", minDateOffsetDays: 7,
        minDateOffsetDaysWhen: { fieldKey: "urgent_request", equals: "Yes", offsetDays: 1 },
        maxDateFieldKey: "booking_date", maxDateOffsetDays: 60,
        maxDateOffsetDaysWhen: { fieldKey: "urgent_request", equals: "Yes", offsetDays: 14 },
      },
    },
    {
      key: "review_date", type: "SHORT_TEXT", inputType: "date", label: "Review date", layoutWidth: 50,
      validation: { minDateFieldKey: "close_date", minDateOffsetMonths: 1, maxDateFieldKey: "close_date", maxDateOffsetMonths: 6 },
    },
    {
      key: "fixed_range_date", type: "SHORT_TEXT", inputType: "date", label: "Fixed range date",
      validation: { minDate: "2026-01-01", maxDate: "2030-12-31" },
    },
    {
      key: "today_date", type: "SHORT_TEXT", inputType: "date", label: "Date of request", helpText: "Made-up help for the date.",
      validation: { defaultToday: true, alwaysDefaultToday: true },
    },
    {
      key: "phone_number", type: "SHORT_TEXT", inputType: "phone", label: "Mobile number", isRequired: true, layoutWidth: 50,
      validation: { splitPhoneCountryCode: true, phoneDefaultCountryCode: "+60" },
    },
    {
      key: "alt_phone", type: "SHORT_TEXT", inputType: "phone", label: "Alternative phone", subtext: "Made-up subtext for a plain phone.",
      layoutWidth: 50,
    },
    {
      key: "meeting_time", type: "SHORT_TEXT", inputType: "time_timezone", label: "Meeting time", layoutWidth: 50,
      validation: { timezoneDefault: "Asia/Tokyo" },
    },
    { key: "greeting", type: "SHORT_TEXT", inputType: "text", label: "Preferred greeting", layoutWidth: 50, validation: { defaultValue: "Hello" } },
  ],
  responses: DATES_RESPONSES,
};
