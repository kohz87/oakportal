import { ALL_FIXED_MESSAGE } from "./all-fixed-message";
import { Icon } from "@/components/ui/Icon";
import type { FormStateLike } from "./form-state-like";
import { formSummaryTop } from "./form-summary-top";

export interface FormSummaryProps {
  state: FormStateLike;
  // Field keys the form shows beside their inputs; their messages are not repeated here.
  shownKeys?: readonly string[];
  className?: string;
}

// The summary at the top of a form after a failed save: one red boxed banner everywhere (the same look as the notices on the
// sign-in pages). It is a status, not an alert: the messages beside the fields are the alerts, so a dialog scrolls to the first
// field, which is also where focus goes. With no field message, focus goes to this summary instead (the hook finds it by
// data-form-summary). Renders nothing when all is well.
export function FormSummary({ state, shownKeys = [], className = "" }: FormSummaryProps) {
  const [title, ...rest] = formSummaryTop(state, shownKeys);
  if (title === undefined) return null;
  return (
    <div className={("form-summary " + className).trim()} role="status" tabIndex={-1} data-form-summary="">
      <div className={title === ALL_FIXED_MESSAGE ? "auth-ok" : "auth-ok bad"}>
        <Icon name={title === ALL_FIXED_MESSAGE ? "check" : "alert"} size={22} />
        <div>
          <b>{title}</b>
          {rest.length > 0 ? <span>{rest.join(" ")}</span> : null}
        </div>
      </div>
    </div>
  );
}
