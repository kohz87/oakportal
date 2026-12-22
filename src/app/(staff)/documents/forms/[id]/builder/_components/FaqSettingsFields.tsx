import { useRef } from "react";
import { SegmentedControl, TogglePill } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import type { FaqDefaultState } from "@/lib/forms/validation/field-validation";
import type { FieldSetup } from "../_lib/field-setup";

type FaqSettings = FieldSetup["info"]["faq"];

export interface FaqSettingsFieldsProps {
  faq: FaqSettings;
  update: (change: Partial<FaqSettings>) => void;
}

const DEFAULT_STATES: readonly FaqDefaultState[] = ["collapsed", "expanded", "first_expanded"];

// The settings of an FAQ block: which items are open when the form opens (all closed, all open, or only the first open),
// the search box, and the main header that hides the list behind it.
export function FaqSettingsFields({ faq, update }: FaqSettingsFieldsProps) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div className="stack" ref={root}>
      <p className="foot-note">Items when the form opens</p>
      <SegmentedControl
        label="Items when the form opens"
        items={[
          { value: "collapsed", label: "All closed" },
          { value: "expanded", label: "All open" },
          { value: "first_expanded", label: "First item open" },
        ]}
        value={faq.defaultState}
        onChange={(value) => {
          const picked = DEFAULT_STATES.find((state) => state === value);
          if (!picked) return;
          update({ defaultState: picked });
          // These are plain buttons, which send no input event, so the drawer is told here.
          if (root.current) markDialogDirty(root.current);
        }}
      />
      <TogglePill label="Show search" checked={faq.search} onChange={(search) => update({ search })} />
      <TogglePill label="Hide behind main header" checked={faq.mainToggle} onChange={(mainToggle) => update({ mainToggle })} />
      {faq.mainToggle ? (
        <TogglePill label="Main header open by default" checked={faq.mainExpanded} onChange={(mainExpanded) => update({ mainExpanded })} />
      ) : null}
    </div>
  );
}
