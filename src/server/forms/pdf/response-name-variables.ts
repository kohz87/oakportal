// The placeholders a response file-name template can use: the form and response, the submit time in Singapore (as Oakcloud's stamps), and
// every answer by its key in lower case. The caller passes masked answers. A value is cut at 160 characters. Extras (the upload placeholders)
// are added last. The list of placeholder names shown in the builder is the builder's own list; this file gives the values.
const ANSWER_VALUE_LIMIT = 160;

export function responseNameVariables(input: {
  formTitle: string;
  formSlug: string;
  submissionId: string;
  submittedAt: Date;
  answers: Record<string, unknown>;
  extra?: Record<string, string>;
}): Record<string, string> {
  const answerText = (value: unknown): string => {
    // A drawn signature is image data, never a name.
    if (typeof value === "string") return value.startsWith("data:") ? "" : value;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string").join(", ");
    if (value !== null && typeof value === "object" && typeof (value as { masked?: unknown }).masked === "string") {
      return (value as { masked: string }).masked;
    }
    return "";
  };
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(input.answers)) {
    values[key.toLowerCase()] = answerText(value).slice(0, ANSWER_VALUE_LIMIT);
  }
  const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Singapore", day: "numeric", month: "short", year: "2-digit" }).format(input.submittedAt);
  const clock = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Singapore", hour: "numeric", minute: "2-digit", hour12: true })
      .formatToParts(input.submittedAt)
      .map((part) => [part.type, part.value]),
  );
  const time = `${clock.hour ?? ""}.${clock.minute ?? ""}${String(clock.dayPeriod ?? "").toUpperCase()}`;
  return {
    ...values,
    form_title: input.formTitle,
    form_slug: input.formSlug,
    submission_id: input.submissionId,
    datetime_stamp: `${day} - ${time}`,
    date_stamp: day,
    time_stamp: time,
    ...(input.extra ?? {}),
  };
}
