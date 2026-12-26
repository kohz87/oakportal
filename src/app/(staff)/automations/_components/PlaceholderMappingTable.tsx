import { Field, FieldWarning, SelectInput, TextInput } from "@/components/ui";
import { parsePlaceholderSource } from "@/server/automations/actions/documents/parse-placeholder-source";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { ANSWER_SOURCE_PREFIX, CONST_SOURCE_PREFIX, TODAY_SOURCE } from "@/server/automations/actions/documents/placeholder-source";
import { placeholderSourceText } from "@/server/automations/actions/documents/placeholder-source-text";

export interface AnswerChoice {
  key: string;
  label: string;
}

export interface PlaceholderMappingTableProps {
  // The placeholders the templates need that a person or automation must set (company fields are left out: they fill themselves), in order.
  keys: readonly string[];
  // The template starts with resolutions, and a text may take their place.
  takesOwnText?: boolean;
  // The step still gives the text of its resolutions, and the template has no place for them any more.
  losesText?: boolean;
  // The saved source text for each placeholder ("answer:<key>", "const:<text>" or "today").
  values: Readonly<Record<string, string>>;
  answerChoices: readonly AnswerChoice[];
  readOnly: boolean;
  onChange: (values: Record<string, string>) => void;
}

// One row per placeholder: where its value comes from. Company fields fill themselves. A row with no source is flagged, and Enable lists it.
export function PlaceholderMappingTable({ keys, takesOwnText = false, losesText = false, values, answerChoices, readOnly, onChange }: PlaceholderMappingTableProps) {
  const isOptional = (key: string) => (takesOwnText || losesText) && key === RESOLUTIONS_TEXT_KEY;
  const setValue = (key: string, text: string) => {
    const { [key]: _was, ...rest } = values;
    void _was;
    // A choice that may be left out is not kept as an empty one: the template's own resolutions print then.
    onChange(text === "" && isOptional(key) ? rest : { ...values, [key]: text });
  };
  return (
    <div className="stack">
      {[...new Set([...keys, ...(takesOwnText || losesText ? [RESOLUTIONS_TEXT_KEY] : [])])].map((key) => {
        const source = values[key] ?? "";
        const parsed = source === "" ? null : parsePlaceholderSource(source);
        // A fixed text is told by its prefix: it stays chosen while its text is still empty or being typed.
        const fixed = source.startsWith(CONST_SOURCE_PREFIX);
        const selected = fixed ? "const" : parsed === null ? "" : parsed.kind === "answer" ? ANSWER_SOURCE_PREFIX + parsed.key : TODAY_SOURCE;
        const options = [
          { value: "", label: isOptional(key) ? (losesText ? "None" : "The template's own resolutions") : "Choose where this comes from" },
          { value: TODAY_SOURCE, label: "Today's date" },
          { value: "const", label: "A fixed text" },
          ...answerChoices.map((choice) => ({ value: ANSWER_SOURCE_PREFIX + choice.key, label: "From the question: " + choice.label })),
        ];
        return (
          <Field key={key} label={key}>
            <SelectInput
              aria-label={key + " source"}
              disabled={readOnly}
              value={selected}
              options={options}
              onChange={(event) => {
                const next = event.target.value;
                setValue(key, next === "const" ? placeholderSourceText({ kind: "const", text: "" }) : next);
              }}
            />
            {selected === "const" ? (
              <TextInput
                aria-label={key + " fixed text"}
                disabled={readOnly}
                value={source.slice(CONST_SOURCE_PREFIX.length)}
                onChange={(event) => setValue(key, placeholderSourceText({ kind: "const", text: event.target.value }))}
              />
            ) : null}
            {losesText && key === RESOLUTIONS_TEXT_KEY ? <FieldWarning>The template has no place for resolutions any more, so this step can&apos;t run. Choose None, or change the template.</FieldWarning> : null}
            {parsed === null && !(source === "" && isOptional(key)) ? <FieldWarning>Choose where this comes from before you turn the automation on.</FieldWarning> : null}
          </Field>
        );
      })}
    </div>
  );
}
