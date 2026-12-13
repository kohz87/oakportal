"use client";

import { SegmentedControl } from "@/components/ui";
import type { SigningOrderChoice } from "../_lib/wizard-types";

export interface SignerOrderControlProps {
  value: SigningOrderChoice;
  onChange: (value: SigningOrderChoice) => void;
}

// Everyone at once, one by one, or in groups A to D.
export function SignerOrderControl({ value, onChange }: SignerOrderControlProps) {
  return (
    <div className="acts esg-order">
      <SegmentedControl
        label="Signing order"
        value={value}
        onChange={(next) => onChange(next as SigningOrderChoice)}
        items={[
          { value: "Parallel", label: "Everyone at once" },
          { value: "Sequential", label: "One by one" },
          { value: "Groups", label: "In groups" },
        ]}
      />
    </div>
  );
}
