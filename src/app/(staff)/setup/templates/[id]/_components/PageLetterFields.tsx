"use client";

import { FontSelect } from "@/components/editor/FontSelect";
import { SizeBox } from "@/components/editor/SizeBox";
import { Field } from "@/components/ui";
import type { PageLetter } from "@/lib/templates/letter/page-letter";

export interface PageLetterFieldsProps {
  value: PageLetter;
  onChange: (letter: PageLetter) => void;
}

// They are part of the document, not of the form around them: naming a form that is not there keeps a save from sending or resetting them.
const NO_FORM = "document-text";

// The font and size of the whole template, beside its page size. Text given a font or size of its own keeps it.
export function PageLetterFields({ value, onChange }: PageLetterFieldsProps) {
  return (
    <>
      <Field label="Font">
        <FontSelect label="Font of the whole template" form={NO_FORM} value={value.font} onPick={(font) => font && onChange({ ...value, font })} />
      </Field>
      <Field label="Font size (pt)">
        <SizeBox label="Font size of the whole template" form={NO_FORM} value={value.sizePt} onPick={(sizePt) => sizePt !== null && onChange({ ...value, sizePt })} />
      </Field>
    </>
  );
}
