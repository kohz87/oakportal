"use client";

import { StartChoice } from "@/components/sections/StartChoice";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { headingNote } from "@/lib/templates/library/heading-note";
import { readSectionSettings } from "@/lib/templates/library/read-section-settings";
import { SECTION_KIND_OPTIONS } from "@/lib/templates/library/section-kind-options";
import { splitHeading } from "@/lib/templates/library/split-heading";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { SectionValues } from "../_lib/section-values";

// The name and kind of a section, and how it starts in a template.
export function SectionSettingsCard({ values, onChange }: { values: SectionValues; onChange: (changes: Partial<SectionValues>) => void }) {
  const { settings } = values;
  // Without a heading beside its wording, one may stand in it.
  const heading = () => values.header ?? splitHeading(values.contentJson === "" ? [] : ((JSON.parse(values.contentJson) as TiptapNode).content ?? []), values.label).header ?? "";
  const more = [...(settings.pageBreakBefore ? ["It starts on a new page."] : []), ...(settings.repeat ? ["It is printed for " + REPEAT_LABELS[settings.repeat] + "."] : [])];
  return (
    <section className="card tpl-lib-card">
      <h2>Settings</h2>
      <Field label="Name">
        {/* A long name is seen whole. It is one line of text all the same. */}
        <TextArea className="tpl-lib-name" rows={1} value={values.label} maxLength={200} onChange={(event) => onChange({ label: event.target.value.replace(/\s*\n\s*/g, " ") })} />
        {settings.numbered ? <span className="foot-note">{headingNote(values.label, heading())}</span> : null}
      </Field>
      <Field label="Kind">
        <SelectInput
          value={values.category}
          options={SECTION_KIND_OPTIONS}
          onChange={(event) => {
            // Whether it has a number goes with its kind.
            const { numbered, numberStop } = readSectionSettings(null, event.target.value);
            onChange({ category: event.target.value, settings: { ...settings, numbered, numberStop } });
          }}
        />
      </Field>
      {values.header === null ? null : (
        <Field label="Heading above the wording">
          <TextInput value={values.header} maxLength={200} onChange={(event) => onChange({ header: event.target.value })} />
        </Field>
      )}
      <StartChoice value={settings.use} onChange={(use) => onChange({ settings: { ...settings, use } })} />
      <p className="foot-note">{["A template starts with this choice and may change it.", ...more].join(" ")}</p>
    </section>
  );
}
