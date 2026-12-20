import { Field, SelectInput } from "@/components/ui";

const ANSWER_TYPES = [
  { value: "text", label: "Plain text" },
  { value: "email", label: "Email address" },
  { value: "phone", label: "Phone number" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "time_timezone", label: "Time with time zone" },
];

export interface RulesAnswerTypeProps {
  value: string;
}

// The answer type of a short-text question. It posts inputType; the save checks that the type is one of these.
export function RulesAnswerType({ value }: RulesAnswerTypeProps) {
  return (
    <div className="stack">
      <Field label="Answer type">
        <SelectInput name="inputType" defaultValue={value} options={ANSWER_TYPES} />
      </Field>
      <p className="foot-note">The rules for the chosen type show here once you save.</p>
    </div>
  );
}
