import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The date boxes with no Today button, because they ask for a past or future day by nature. A new box has the button unless it is added here.
// WarnedDateInput turns it off for a date that belongs in the past (both incorporation dates of a company).
const ALWAYS_OFF: Record<string, number> = {
  "src/app/(staff)/companies/[id]/_components/DirectorFeesForm.tsx": 1, // the financial year end
  "src/app/(staff)/companies/[id]/_components/SetPeriodForm.tsx": 2, // the ends of a financial period
  "src/app/(staff)/companies/_components/ChargeRow.tsx": 1, // when a charge was registered
  "src/app/(staff)/documents/forms/[id]/_components/settings/ClosingSettingsCard.tsx": 1, // today with no time is 00:00, which closes a form at once
  "src/app/(staff)/documents/forms/[id]/builder/_components/RulesDateBound.tsx": 1, // a fixed limit: "Today" in its list means a moving one
  "src/app/(staff)/documents/forms/[id]/builder/_components/RulesDefaultField.tsx": 1, // a fixed first answer, which would be old tomorrow
  "src/app/(staff)/documents/intake/_components/IntakeFieldEdit.tsx": 1, // incorporation and registration
  "src/app/(staff)/pipelines/[id]/_components/StageSettingsFields.tsx": 1, // the day a stage waits for
  "src/app/(staff)/setup/calendar/_components/AddHolidayForm.tsx": 1, // a coming holiday
  "src/app/(staff)/setup/rules/_components/PreviewDatesCard.tsx": 3, // a sample period and incorporation date
};
// Boxes whose question is written by the firm: its own words decide.
const BY_WORDS = [
  "src/app/(public)/f/[publicId]/_components/PublicFormDateControl.tsx",
  "src/app/(staff)/documents/generate/_components/FieldInput.tsx",
  "src/app/(staff)/services/_components/ServiceParameterForm.tsx",
  "src/app/(staff)/setup/catalog/_components/ParameterField.tsx",
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

describe("date boxes without a Today button", () => {
  const sources = files("src/app").map((path) => [path, readFileSync(path, "utf8")] as const);
  it("are exactly these", () => {
    const off = sources.flatMap(([path, text]) => {
      const count = text.split("todayShortcut={false}").length - 1;
      return count > 0 ? [[path, count]] : [];
    });
    expect(Object.fromEntries(off)).toEqual(ALWAYS_OFF);
  });
  it("go by the question's words where the firm writes the question", () => {
    const byWords = sources.filter(([, text]) => text.includes("todayShortcut={!asksPastOrFutureDay(")).map(([path]) => path);
    expect(byWords.sort()).toEqual([...BY_WORDS].sort());
  });
});
