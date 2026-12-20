// The default rules of a field: a default text, the today switches, the phone and time zone defaults (each only when it
// is on Oakcloud's list, otherwise the Singapore code or zone), and the split phone code switch.
import { DEFAULT_PHONE_COUNTRY_CODE, PHONE_COUNTRY_CODE_VALUES } from "@/lib/forms/validation/phone-country-codes";
import { DEFAULT_TIMEZONE, TIMEZONE_VALUES } from "@/lib/forms/validation/timezone-values";
import type { DefaultRules } from "@/lib/forms/validation/field-validation";

export function readDefaultRules(v: Record<string, unknown>): DefaultRules {
  // The default text is kept as stored (not trimmed); an empty one reads as null.
  const text = typeof v.defaultValue === "string" && v.defaultValue.length > 0 && v.defaultValue.length <= 5000
    ? v.defaultValue
    : null;
  const phone = typeof v.phoneDefaultCountryCode === "string" ? v.phoneDefaultCountryCode.trim() : "";
  const zone = typeof v.timezoneDefault === "string" ? v.timezoneDefault.trim() : "";
  return {
    defaultValue: text,
    defaultToday: v.defaultToday === true,
    alwaysDefaultToday: v.alwaysDefaultToday === true,
    splitPhoneCountryCode: v.splitPhoneCountryCode === true,
    phoneDefaultCountryCode: PHONE_COUNTRY_CODE_VALUES.includes(phone) ? phone : DEFAULT_PHONE_COUNTRY_CODE,
    timezoneDefault: TIMEZONE_VALUES.includes(zone) ? zone : DEFAULT_TIMEZONE,
  };
}
