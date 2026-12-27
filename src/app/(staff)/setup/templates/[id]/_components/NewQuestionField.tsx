"use client";

import { useState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { repeatAliases } from "@/lib/templates/repeat-aliases";
import { isRuleField } from "@/lib/templates/sections/is-rule-field";
import { questionKey } from "@/lib/templates/sections/question-key";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export interface NewQuestionFieldProps {
  doc: TiptapNode;
  onAdd: (key: string) => void;
}

// Adds a question that is only there to decide a section, such as "Nominee director".
export function NewQuestionField({ doc, onAdd }: NewQuestionFieldProps) {
  const [words, setWords] = useState("");
  const [error, setError] = useState<string | null>(null);
  const add = () => {
    const key = questionKey(words);
    if (key && isRuleField(key, repeatAliases(doc))) onAdd(key);
    else setError("Use a few plain words, starting with a letter, such as Nominee director.");
  };
  return (
    <>
      <Field label="New question">
        <TextInput
          value={words}
          maxLength={100}
          placeholder="Nominee director"
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            setWords(event.target.value);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") add();
          }}
        />
        {error ? (
          <span className="foot-note" role="alert">
            {error}
          </span>
        ) : (
          <span className="foot-note">Asked each time a document is made, to answer Yes or No. For other answers, make the field first, with Insert field above the paper.</span>
        )}
      </Field>
      <div className="acts">
        <Button onClick={add} disabled={words.trim() === ""}>
          Use this question
        </Button>
      </div>
    </>
  );
}
