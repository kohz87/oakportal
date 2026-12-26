"use client";

import { SegmentedControl } from "@/components/ui";
import type { SectionUse } from "@/lib/templates/sections/oak-node-schemas";

// How a section starts: always on, or one that can be switched off and is on or off at the start. The library, a template and a document all ask it this way.
export function StartChoice({ value, onChange }: { value: SectionUse; onChange: (value: SectionUse) => void }) {
  return (
    <>
      <div className="field">
        <span>In a document</span>
        <SegmentedControl
          label="In a document"
          compact
          items={[{ value: "always", label: "Always on" }, { value: "may", label: "Can be switched off" }]}
          value={value === "required" ? "always" : "may"}
          onChange={(next) => onChange(next === "always" ? "required" : value === "off" ? "off" : "on")}
        />
      </div>
      {value === "required" ? null : (
        <div className="field">
          <span>At the start</span>
          <SegmentedControl label="At the start" compact items={[{ value: "on", label: "On" }, { value: "off", label: "Off" }]} value={value} onChange={(next) => onChange(next as SectionUse)} />
        </div>
      )}
    </>
  );
}
