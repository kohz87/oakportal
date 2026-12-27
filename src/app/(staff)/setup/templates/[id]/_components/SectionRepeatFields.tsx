"use client";

import { Field, SelectInput } from "@/components/ui";
import { personRule } from "@/lib/templates/repeats/person-rule";
import { personRuleText } from "@/lib/templates/repeats/person-rule-text";
import { OFFICER_POSTS } from "@/lib/templates/repeats/officer-posts";
import { postLabel } from "@/lib/templates/repeats/post-label";
import { REPEAT_NOTES } from "@/lib/templates/repeats/repeat-notes";
import { REPEAT_OPTIONS } from "@/lib/templates/repeats/repeat-options";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import type { SectionAttrs, SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

export interface SectionRepeatFieldsProps {
  attrs: SectionAttrs;
  /** A numbered one with a heading, which prints once over what prints for each person. */
  hasHeading?: boolean;
  onChange: (changes: Partial<Pick<SectionAttrs, "repeat" | "rule" | "posts">>) => void;
}

// Whether a section prints once, or for each person or resolution of a list, and for which of the people.
export function SectionRepeatFields({ attrs, hasHeading = false, onChange }: SectionRepeatFieldsProps) {
  const { repeat, posts } = attrs;
  const rule = personRule(attrs);
  const field = (repeat ? REPEAT_ITEM_NAMES[repeat][0] : "") + ".isCorporate";
  const known = [
    { value: "all", label: "Everyone in the list", rule: null },
    { value: "people", label: "People only", rule: { field, op: "equals" as const, value: "" } },
    { value: "companies", label: "Companies only", rule: { field, op: "truthy" as const } },
  ];
  const chosen = known.find((one) => (rule === null ? one.rule === null : one.rule !== null && personRuleText(one.rule) === personRuleText(rule)));
  return (
    <>
      <Field label="Print it">
        <SelectInput
          value={repeat ?? ""}
          options={REPEAT_OPTIONS}
          // A rule about one person means nothing in another list.
          onChange={(event) => onChange({ repeat: (event.target.value || null) as SectionRepeat | null, posts: null, ...(rule ? { rule: null } : {}) })}
        />
        {repeat ? <span className="foot-note">{(hasHeading && repeat !== "resolutions" ? "Its heading prints once, its words for each. " : "") + REPEAT_NOTES[repeat]}</span> : null}
      </Field>
      {repeat === "officers" ? (
        <Field label="Post">
          <SelectInput
            value={posts?.join("+") ?? ""}
            options={[{ value: "", label: "Any post" }, ...(posts && posts.length > 1 ? [{ value: posts.join("+"), label: posts.map(postLabel).join(", ") }] : []), ...OFFICER_POSTS.map((post) => ({ value: post, label: postLabel(post) }))]}
            onChange={(event) => onChange({ posts: OFFICER_POSTS.filter((post) => event.target.value.split("+").includes(post)).length > 0 ? OFFICER_POSTS.filter((post) => event.target.value.split("+").includes(post)) : null })}
          />
        </Field>
      ) : null}
      {repeat && repeat !== "resolutions" ? (
        <Field label="Who it is for">
          <SelectInput
            value={chosen?.value ?? "other"}
            options={[...known.map(({ value, label }) => ({ value, label })), ...(chosen || !rule ? [] : [{ value: "other", label: personRuleText(rule) }])]}
            onChange={(event) => {
              const next = known.find((one) => one.value === event.target.value);
              // "Everyone" leaves a rule that decides whether the section is used as it is.
              if (next && (next.rule || rule)) onChange({ rule: next.rule });
            }}
          />
          {rule === null && attrs.rule ? <span className="foot-note">A section has one rule. Choosing here replaces the one that turns it on.</span> : null}
        </Field>
      ) : null}
    </>
  );
}
