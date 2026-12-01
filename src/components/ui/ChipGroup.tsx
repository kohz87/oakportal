"use client";

import { Chip } from "./Chip";
import { cx } from "./cx";
import { markDialogDirty } from "./mark-dialog-dirty";

export interface ChipOption {
  value: string;
  label: string;
}

type SingleChipProps = {
  multiple?: false;
  value: string;
  onChange: (value: string) => void;
};

type MultiChipProps = {
  multiple: true;
  value: readonly string[];
  onChange: (value: string[]) => void;
};

export type ChipGroupProps = {
  options: readonly ChipOption[];
  label?: string;
  // Id of the element that describes the group (a hint under it).
  describedBy?: string;
  className?: string;
} & (SingleChipProps | MultiChipProps);

export function ChipGroup(props: ChipGroupProps) {
  const { options, label, className, describedBy } = props;
  return (
    <div className={cx("chips", className)} role="group" aria-label={label} aria-describedby={describedBy}>
      {options.map((option) => {
        if (props.multiple) {
          const selected = props.value.includes(option.value);
          const next = selected
            ? props.value.filter((v) => v !== option.value)
            : [...props.value, option.value];
          return (
            <Chip
              key={option.value}
              selected={selected}
              onClick={(event) => {
                props.onChange(next);
                markDialogDirty(event.currentTarget);
              }}
            >
              {option.label}
            </Chip>
          );
        }
        return (
          <Chip
            key={option.value}
            selected={props.value === option.value}
            onClick={(event) => {
              props.onChange(option.value);
              markDialogDirty(event.currentTarget);
            }}
          >
            {option.label}
          </Chip>
        );
      })}
    </div>
  );
}
