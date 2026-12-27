"use client";

import { useState } from "react";
import { Field, SelectInput } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { NEW_QUESTION, ruleFieldOptions } from "../_lib/rule-field-options";
import { startRule } from "../_lib/start-rule";
import { NewQuestionField } from "./NewQuestionField";
import { RuleAnswerFields } from "./RuleAnswerFields";

export interface SectionRuleFieldsProps {
  rule: SectionRule | null;
  doc: TiptapNode;
  specs: readonly FieldSpec[];
  onChange: (rule: SectionRule | null) => void;
}

// The one rule a section may have: which field turns it on, and by what answer.
export function SectionRuleFields({ rule, doc, specs, onChange }: SectionRuleFieldsProps) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Field label="Turn it on by a field">
        <SelectInput
          value={asking ? NEW_QUESTION : (rule?.field ?? "")}
          options={ruleFieldOptions(doc, specs)}
          onChange={(event) => {
            const field = event.target.value;
            setAsking(field === NEW_QUESTION);
            if (field !== NEW_QUESTION) onChange(field ? startRule(field, specs, doc) : null);
          }}
        />
      </Field>
      {asking ? (
        <NewQuestionField
          doc={doc}
          onAdd={(field) => {
            setAsking(false);
            onChange(startRule(field, specs, doc));
          }}
        />
      ) : null}
      {rule && !asking ? <RuleAnswerFields rule={rule} doc={doc} specs={specs} onChange={onChange} /> : null}
    </>
  );
}
