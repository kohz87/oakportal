import type { ReactNode } from "react";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { publicCellClass } from "./public-cell-class";

export interface PublicFormCellProps {
  field: PublicFormField;
  /** The question sits inside a rule wrapper (a fieldset the rules script can hide). */
  rule: boolean;
  children: ReactNode;
}

// The outermost element of one question in the public grid: its width and new-row classes, and the rule wrapper the
// rules script hides when a rule turns the question off.
export function PublicFormCell({ field, rule, children }: PublicFormCellProps) {
  const className = publicCellClass(field.layoutWidth, readFieldValidation(field.validation).layoutBreakBefore);
  if (rule) {
    return (
      <fieldset role="none" className={"pub-rule " + className} data-rule-key={field.key}>
        {children}
      </fieldset>
    );
  }
  return <div className={className}>{children}</div>;
}
