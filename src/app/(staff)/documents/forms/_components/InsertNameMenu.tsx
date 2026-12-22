"use client";

import { MoreMenu } from "@/components/ui";

export interface InsertNameMenuProps {
  label: string;
  variables: readonly { name: string; description: string }[];
  questions: readonly { key: string; label: string }[];
  onInsert: (name: string) => void;
}

// An "Insert" button that opens a list of the parts a file name can use: the details of the response first, then the answer to each
// question. The list shows plain words; choosing one passes its name back and closes the list.
export function InsertNameMenu({ label, variables, questions, onInsert }: InsertNameMenuProps) {
  return (
    <MoreMenu label={label} text="Insert">
      {(close) => (
        <div className="stack tight frm-insert-list">
          <p className="pop-head">About the response</p>
          {variables.map((variable) => (
            <button
              key={"detail-" + variable.name}
              type="button"
              onClick={() => {
                onInsert(variable.name);
                close();
              }}
            >
              {variable.description}
            </button>
          ))}
          {questions.length === 0 ? null : <p className="pop-head">Answers</p>}
          {questions.map((question) => (
            <button
              key={"answer-" + question.key}
              type="button"
              onClick={() => {
                onInsert(question.key);
                close();
              }}
            >
              {question.label}
            </button>
          ))}
        </div>
      )}
    </MoreMenu>
  );
}
