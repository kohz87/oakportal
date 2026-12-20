import { useId } from "react";
import { INFO_TINTS } from "@/lib/forms/info-tints";
import type { InfoTint } from "@/lib/forms/tint-of-colour";

export interface InfoTintPickerProps {
  value: InfoTint | null;
  onChange: (id: InfoTint | null) => void;
}

// The background of an info block: None, or one of the token tints. Each swatch has its name beside it, so colour is never
// the only clue. The swatch classes (tint-blue and so on) come from the app's tokens; no hex value is shown or written here.
export function InfoTintPicker({ value, onChange }: InfoTintPickerProps) {
  const groupName = useId();
  const options: { id: InfoTint | null; label: string }[] = [{ id: null, label: "None" }, ...INFO_TINTS.map((tint) => ({ id: tint.id, label: tint.label }))];

  return (
    <fieldset className="tint-picker">
      <legend>Background</legend>
      <div className="tint-options">
        {options.map((option) => {
          const key = option.id ?? "none";
          return (
            <label key={key} className="tint-option">
              <input
                type="radio"
                className="tint-radio"
                name={groupName}
                value={key}
                checked={option.id === value}
                onChange={() => onChange(option.id)}
              />
              <span className={option.id ? `tint-swatch tint-${option.id}` : "tint-swatch tint-none"} aria-hidden="true" />
              <span className="tint-name">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
