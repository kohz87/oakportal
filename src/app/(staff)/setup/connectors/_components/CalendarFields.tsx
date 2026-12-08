import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, TextInput } from "@/components/ui";
import { fieldText } from "../_lib/field-value";
import type { ConnectorFieldProps } from "./connector-field-props";
import { SwitchField } from "./SwitchField";

// The firm calendar in the shared mailbox that receives deadlines and task due dates.
export function CalendarFields({ values, errors }: ConnectorFieldProps) {
  return (
    <fieldset className="fs">
      <legend>Calendar</legend>
      <SwitchField name="calendarEnabled" label="Put deadlines and task due dates in the firm calendar" checked={values.calendarEnabled === true} />
      <Field label="Calendar name">
        <TextInput name="calendarName" defaultValue={fieldText(values, "calendarName") || "Oakportal deadlines"} maxLength={255} />
        <FieldMessages name="calendarName" messages={errors.calendarName} />
      </Field>
      <p className="foot-note">Needs the shared mailbox. Events go one way, from Oakportal to Outlook.</p>
    </fieldset>
  );
}
