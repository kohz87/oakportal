import { InfoTip } from "@/components/ui";
import type { PublicChoiceOption as PublicOption } from "@/server/forms/public/to-public-option";
import type { StoredChoiceAnswer } from "@/server/forms/choices/choice-answer-types";
import { PublicChoiceChildren } from "./PublicChoiceChildren";
import { PublicChoiceDetail } from "./PublicChoiceDetail";

export interface PublicChoiceOptionProps {
  field: { key: string };
  option: PublicOption;
  index: number;
  multiple: boolean;
  entry?: StoredChoiceAnswer;
  layout: "list" | "buttons" | "row";
  /** True when the page holds an answer (a draft or the defaults): a choice not in it starts unticked. Defaults to whether entry is set. */
  hasDraft?: boolean;
  /** The page was opened from a saved draft: nested choices not in it start unticked. */
  draftLoaded?: boolean;
  /** The browser asks for one pick (a required single choice with nothing picked yet). */
  required?: boolean;
  autoFocus?: boolean;
  /** The question cannot be changed: every box is switched off. */
  readOnly?: boolean;
}

// One choice as a labelled box. A choice with a show rule carries it as data for the script; a choice that is always ticked is
// locked and says so. Its tooltip, detail text, Other box and nested choices sit under the label.
export function PublicChoiceOption({
  field,
  option,
  index,
  multiple,
  entry,
  layout,
  hasDraft,
  draftLoaded = false,
  required = false,
  autoFocus = false,
  readOnly = false,
}: PublicChoiceOptionProps) {
  // The caller hands over only the entry that belongs to this option.
  const picked = entry !== undefined;
  const checked = (hasDraft ?? entry !== undefined) ? picked : option.defaultSelected;
  // Only a multiple-choice option can be locked on: a single choice always has one pick to change.
  const locked = multiple && option.requiredSelected;
  const hasDetail = option.detailHtml !== null;
  const pillClass = layout === "buttons" ? " pub-opt-pill" + (hasDetail ? " pub-opt-card" : "") : "";
  const rule = option.condition ? JSON.stringify(option.condition) : undefined;
  return (
    <div className={"pub-opt" + pillClass} data-option-rule={rule} data-option-locked={locked ? "true" : undefined}>
      <label>
        <input
          type={multiple ? "checkbox" : "radio"}
          name={"answer:" + field.key}
          value={option.value}
          defaultChecked={checked || locked}
          disabled={locked || readOnly}
          required={required}
          autoFocus={autoFocus || undefined}
        />{" "}
        {option.label}
        {locked ? " (Required)" : ""}
      </label>
      {option.tooltip ? <InfoTip label={"More about " + option.label}>{option.tooltip}</InfoTip> : null}
      {/* The detail text is always shown, also on a button card before it is picked: it helps the person choose. */}
      {option.detailHtml ? <div className="pub-opt-body" dangerouslySetInnerHTML={{ __html: option.detailHtml }} /> : null}
      {option.other || option.children.length > 0 ? (
        <div className="pub-opt-more">
          {option.other ? (
            <PublicChoiceDetail
              field={field}
              optionIndex={index}
              option={option}
              text={typeof entry === "object" && entry !== null && typeof entry.detailText === "string" ? entry.detailText : ""}
            />
          ) : null}
          <PublicChoiceChildren field={field} option={option} optionIndex={index} entry={entry} hasDraft={draftLoaded} readOnly={readOnly} />
        </div>
      ) : null}
    </div>
  );
}
