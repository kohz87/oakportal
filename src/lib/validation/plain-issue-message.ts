import { REAL_DATE_MESSAGE } from "./date-message";
import type { z } from "zod";
import { formatIssueMessage } from "./format-issue-message";
import { isDateKey } from "./is-date-key";
import { issueSubject } from "./issue-subject";
import { requiredMessage } from "./required-message";
import { validSubjectMessage } from "./valid-subject-message";

type RawIssue = z.core.$ZodRawIssue;

// Turns one zod issue into a plain sentence for the person. Used as the global zod customError, so it only runs for an
// issue whose schema gave no message of its own.
export function plainIssueMessage(issue: RawIssue): string {
  const path = issue.path ?? [];
  const bag = issue as unknown as Record<string, unknown>;
  const origin = String(bag.origin ?? "");
  switch (issue.code) {
    case "invalid_type": {
      if (issue.input === undefined || issue.input === null) return requiredMessage(path);
      if (bag.expected === "number" || bag.expected === "int") return "Enter a number.";
      if (bag.expected === "boolean") return "Choose yes or no.";
      if (bag.expected === "date" || isDateKey(path)) return REAL_DATE_MESSAGE;
      return validSubjectMessage(path);
    }
    case "too_small": {
      const min = Number(bag.minimum);
      if (origin === "string") return min <= 1 ? requiredMessage(path) : "Enter at least " + min + " characters.";
      if (origin === "array" || origin === "set") return min <= 1 ? "Choose at least one option." : "Choose at least " + min + ".";
      if (origin === "date") return "Enter a later date.";
      return bag.inclusive === false ? "Enter a number above " + min + "." : "Enter a number of at least " + min + ".";
    }
    case "too_big": {
      const max = Number(bag.maximum);
      if (origin === "string") return "Too long: keep it under " + (bag.inclusive === false ? max : max + 1) + " characters.";
      if (origin === "array" || origin === "set") return "Choose no more than " + max + ".";
      if (origin === "date") return "Enter an earlier date.";
      return bag.inclusive === false ? "Enter a number below " + max + "." : "Enter a number of " + max + " or less.";
    }
    case "invalid_format": {
      const format = String(bag.format ?? "");
      // A date, time or date-time box left empty says what is missing by the field's own name ("Enter the cessation date."), not that the date is not real.
      if ((format === "date" || format === "datetime" || format === "time") && typeof issue.input === "string" && issue.input.trim() === "") {
        const subject = issueSubject(path);
        return subject ? "Enter the " + subject + "." : requiredMessage(path);
      }
      return formatIssueMessage(format, path);
    }
    case "invalid_value":
      return "Choose an option.";
    // The key of a record is something a person typed; it is never put into a message.
    case "invalid_key":
    case "invalid_element":
      return "Check this entry.";
    case "unrecognized_keys":
      return "Something unexpected was sent. Reload the page and try again.";
    default:
      return validSubjectMessage(path);
  }
}
