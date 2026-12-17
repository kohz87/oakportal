"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { Party, PartyRule, PartySource } from "@/lib/templates/party/party-types";
import { PartyContactSearch } from "./PartyContactSearch";
import { PartySourceList } from "./PartySourceList";

const SOURCE_LABEL: Record<PartySource, string> = { officers: "Officers", shareholders: "Shareholders", contacts: "Any contact" };

export interface PartyPickerProps {
  heading: string;
  rule: PartyRule;
  officers: Party[];
  shareholders: Party[];
  chosenKeys: string[];
  onToggle: (party: Party) => void;
}

// Where the people for one list come from: the officers, the shareholders, or any contact (searched). The source choice is hidden when the
// rule offers one. A company is not listed in the directors' or officers' lists, which are for people.
export function PartyPicker({ heading, rule, officers, shareholders, chosenKeys, onToggle }: PartyPickerProps) {
  const [source, setSource] = useState<PartySource>(rule.sources[0] ?? "officers");
  const officersOnly = rule.sources.length === 1 && rule.sources[0] === "officers";
  const people = (list: Party[]) => (officersOnly ? list.filter((party) => !party.corporate) : list);
  const name = heading.replace(/\s+/g, "-").toLowerCase();
  return (
    <div className="party-picker">
      {rule.sources.length > 1 ? (
        <SegmentedControl
          label={"Where to pick people from: " + heading}
          value={source}
          onChange={(value) => setSource(value as PartySource)}
          items={rule.sources.map((item) => ({ value: item, label: SOURCE_LABEL[item] }))}
        />
      ) : null}
      {source === "contacts" ? (
        <PartyContactSearch chosenKeys={chosenKeys} single={rule.single} name={name} label={heading} onToggle={onToggle} />
      ) : (
        <PartySourceList
          // A search and page belong to one source; switching starts afresh.
          key={source}
          label={heading}
          parties={people(source === "officers" ? officers : shareholders)}
          chosenKeys={chosenKeys}
          single={rule.single}
          name={name}
          onToggle={onToggle}
        />
      )}
    </div>
  );
}
