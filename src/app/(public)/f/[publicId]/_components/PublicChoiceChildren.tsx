import type { PublicChoiceOption } from "@/server/forms/public/to-public-option";
import type { StoredChoiceAnswer } from "@/server/forms/choices/choice-answer-types";
import { childInputName } from "@/server/forms/public/child-input-name";
import { PublicChoiceDetail } from "./PublicChoiceDetail";

export interface PublicChoiceChildrenProps {
  field: { key: string };
  option: PublicChoiceOption;
  optionIndex: number;
  entry?: StoredChoiceAnswer;
  /** The page holds a saved answer: nested choices not in it start unticked. */
  hasDraft?: boolean;
  /** The question cannot be changed: every box is switched off. */
  readOnly?: boolean;
}

// The nested choices under a ticked option: radios for "pick one", checkboxes for "pick several". The group is named for its parent.
export function PublicChoiceChildren({ field, option, optionIndex, entry, hasDraft = false, readOnly = false }: PublicChoiceChildrenProps) {
  if (option.children.length === 0) return null;
  const draftChildren = typeof entry === "object" && entry !== null && Array.isArray(entry.children) ? entry.children : null;
  const picked = draftChildren ? draftChildren.map((child) => (typeof child === "string" ? child : child.value)) : hasDraft ? [] : null;
  const single = option.childMode === "single";
  // The Other text a draft holds for one nested choice ("" when none).
  const detailOf = (value: string): string => {
    const hit = draftChildren?.find((child) => typeof child === "object" && child !== null && child.value === value);
    return hit && typeof hit === "object" && typeof hit.detailText === "string" ? hit.detailText : "";
  };
  // "Pick one" with an always-ticked choice: that one is ticked and the others are switched off.
  const lockedSingle = single ? option.children.find((child) => child.requiredSelected) : undefined;
  return (
    <fieldset className="pub-children" aria-label={"Choose for " + option.label}>
      {option.children.map((child, childIndex) => {
        const checked = lockedSingle ? child === lockedSingle : picked ? picked.some((value) => value.trim() === child.value.trim()) : child.defaultSelected;
        const locked = !single && child.requiredSelected;
        const disabled = locked || lockedSingle !== undefined || readOnly;
        return (
          <div className="pub-opt" key={child.value}>
            <label>
              <input
                type={single ? "radio" : "checkbox"}
                name={childInputName(field.key, optionIndex)}
                value={child.value}
                defaultChecked={checked || locked}
                disabled={disabled}
              />
              {" "}
              {child.label}
              {locked || child === lockedSingle ? " (Required)" : ""}
            </label>
            {child.other ? (
              <PublicChoiceDetail
                field={field}
                optionIndex={optionIndex}
                childIndex={childIndex}
                option={child}
                text={detailOf(child.value)}
              />
            ) : null}
          </div>
        );
      })}
    </fieldset>
  );
}
