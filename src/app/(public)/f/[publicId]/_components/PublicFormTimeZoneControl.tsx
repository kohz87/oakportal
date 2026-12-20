"use client";

import { useState } from "react";
import { SelectInput } from "@/components/ui";
import { TimeInput } from "@/components/ui/TimeInput";
import { timeZoneLabel } from "@/lib/forms/checks/time-zone-label";
import { readTimeZoneAnswer } from "@/lib/forms/checks/read-time-zone-answer";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { TIMEZONE_VALUES } from "@/lib/forms/validation/timezone-values";
import { formatTimeText } from "@/lib/time/format-time-text";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFieldAria } from "./public-field-aria";

export interface PublicFormTimeZoneControlProps {
  field: PublicFormField;
  value: unknown;
  id: string;
  aria: PublicFieldAria;
}

// A time with its zone: a time box (the house clock input) and a zone select. The stored answer is read whatever its shape, and the
// time shows as "2:30 pm". Both post by name, so it works with script off; the server joins them as "14:30 Asia/Tokyo".
export function PublicFormTimeZoneControl({ field, value, id, aria }: PublicFormTimeZoneControlProps) {
  const name = answerInputName(field.key);
  const rules = readFieldValidation(field.validation);
  const initial = readTimeZoneAnswer(value, rules.timezoneDefault);
  const [time, setTime] = useState(formatTimeText(initial.time));
  const zones = TIMEZONE_VALUES.includes(initial.zone) ? TIMEZONE_VALUES : [initial.zone, ...TIMEZONE_VALUES];
  return (
    <div className="pub-split">
      <TimeInput
        id={id}
        required={field.isRequired}
        name={name}
        value={time}
        onChange={(event) => setTime(event.target.value)}
        aria-invalid={aria["aria-invalid"]}
        aria-describedby={aria["aria-describedby"]}
      />
      <SelectInput
        name={name + ":zone"}
        defaultValue={initial.zone}
        aria-label="Time zone"
        options={zones.map((zone) => ({ value: zone, label: timeZoneLabel(zone) }))}
      />
    </div>
  );
}
