import { SegmentedControl, TogglePill } from "@/components/ui";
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
  return (
    <div className="stack">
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
          if (picked) update({ defaultState: picked });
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
