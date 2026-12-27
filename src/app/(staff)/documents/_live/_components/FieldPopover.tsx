"use client";

import { useLayoutEffect, useState, type RefObject } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { OverlayPortal } from "@/components/ui/OverlayPortal";
import { TextInput } from "@/components/ui/TextInput";
import { listCodeAnswers } from "@/lib/live-doc/list-code-answers";
import { liveFieldSpecs } from "@/lib/live-doc/live-field-specs";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { liveSourceText } from "@/lib/live-doc/live-source-text";
import { asksSamePerson } from "@/lib/live-doc/people/asks-same-person";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { typedCodeProblem } from "@/lib/templates/gone/typed-code-problem";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { DeskAsks } from "../_lib/desk-types";
import { focusFirst } from "../_lib/focus-first";
import { setLiveValues, type LiveValues } from "../_lib/set-live-values";
import { typedValue } from "../_lib/typed-value";
import { withCodeProblems } from "../_lib/with-code-problems";
import { LiveAnswer } from "./LiveAnswer";
import { PersonDateBox } from "./PersonDateBox";
import { SamePerson } from "./SamePerson";

export interface FieldPopoverProps {
  boxRef: RefObject<HTMLDivElement | null>;
  state: LiveState;
  attrs: FieldAttrs;
  /** How many times the text shows this field. */
  places: number;
  asks: DeskAsks;
  /** The field in the text, to stand beside. */
  anchor: () => Element | null;
  /** another: the name typed is that of another person, not a corrected spelling. */
  onChange: (values: LiveValues, another: boolean) => void;
  /** Null where the text of the place is not a person's to write, as in a signature block. */
  onOwnText: ((text: string) => void) | null;
  /** Goes to the field's own box beside the text; null when it has none. */
  onBox: (() => void) | null;
}

// What opens when a field in the text is clicked: its value, where it came from, and the two ways to change it: everywhere it stands, or only
// here as the person's own words. Another name for a listed person is asked about first: a corrected spelling keeps their record. Nothing changes until one of the two is chosen.
export function FieldPopover({ boxRef, state, attrs, places, asks, anchor, onChange, onOwnText, onBox }: FieldPopoverProps) {
  const [values, setValues] = useState<LiveValues>({});
  const [asking, setAsking] = useState(false);
  const field = readLiveField(state, attrs);
  const draft = setLiveValues(state, values, attrs.person, null);
  const value = readLiveField(draft, attrs)?.value ?? "";
  const stored = attrs.person || !Object.hasOwn(state.fields, attrs.key) ? null : state.fields[attrs.key]!;
  const masked = value !== "" && isMaskedId(value) && (values[attrs.key] ?? field)?.idKey != null;

  // Neither everywhere nor here as somebody's own words: it could not be finalised.
  const code = typedCodeProblem(value);

  // Under the field, or above it when there is more room there. On a phone the style sheet keeps it at the bottom of the screen, and the
  // field is brought out from under it.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const at = anchor()?.getBoundingClientRect();
    if (!box || !at) return;
    const { offsetWidth: width, offsetHeight: height } = box;
    const above = at.bottom + height + 12 > window.innerHeight && at.top > height + 90;
    box.style.left = Math.max(12, Math.min(at.left, document.documentElement.clientWidth - width - 12)) + window.scrollX + "px";
    box.style.top = (above ? at.top - height - 8 : at.bottom + 8) + window.scrollY + "px";
    if (at.bottom > box.getBoundingClientRect().top && getComputedStyle(box).position === "fixed") anchor()?.scrollIntoView({ block: "center" });
  });
  // Before the next key is read, so nothing typed right after a click is lost.
  useLayoutEffect(() => focusFirst(boxRef.current), [boxRef, asking]);

  const label = field?.label ?? attrs.key;
  const change = (next: LiveValues) => setValues((now) => ({ ...now, ...next }));
  const from = stored ? { source: stored.source, note: stored.sourceNote, name: stored.byId ? (asks.names[stored.byId] ?? null) : null } : field && { source: field.source, note: field.source === "contact" ? field.personName : null, name: null };
  const spec = stored && liveFieldSpecs(state).find((one) => one.key === attrs.key);
  return (
    <OverlayPortal>
      <div ref={boxRef} className="live-pop" role="dialog" aria-label={asking ? "Same person?" : label}>
        {asking ? (
          <SamePerson before={field?.value ?? ""} after={value} onSame={() => onChange(values, false)} onOther={() => onChange(values, true)} />
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (code) return focusFirst(boxRef.current);
              if (asksSamePerson(attrs, field?.value ?? "", value)) setAsking(true);
              else onChange(values, false);
            }}
          >
            {spec ? (
              <LiveAnswer
                asks={withCodeProblems(asks, listCodeAnswers(draft))}
                state={draft}
                spec={spec}
                question={splitCompanyQuestions(liveFieldSpecs(state)).questions.find((one) => one.key === attrs.key) ?? null}
                name="live-field"
                onChange={change}
              />
            ) : field && /(^|\.)appointmentDate$/.test(attrs.key) ? (
              <PersonDateBox label={field.personName ? label + " · " + field.personName : label} value={value} onChange={(printed) => change({ [attrs.key]: typedValue(printed) })} />
            ) : field ? (
              <Field label={field.personName ? label + " · " + field.personName : label}>
                <TextInput name="live-field" value={value} maxLength={500} aria-invalid={code ? true : undefined} onChange={(event) => change({ [attrs.key]: typedValue(event.target.value) })} />
                {code ? (
                  <span className="form-error" role="alert">
                    {code}
                  </span>
                ) : null}
              </Field>
            ) : (
              <p>This field has no value in this document. Select it in the text and type over it.</p>
            )}
            <p className="live-pop-from">{field?.value && from ? ((stored && asks.sourceText?.(attrs.key, stored)) ?? (from.source === "person" || from.source === "batch" ? "" : "From: ") + liveSourceText(from)) : "No value yet"}</p>
            {field ? (
              <>
                <Button type="submit">{(field.value ? "Change" : "Fill") + (places > 1 ? " in all " + places + " places" : field.value ? " it" : " it in")}</Button>
                {onOwnText ? (
                  <Button variant="ghost" disabled={masked || code !== null} onClick={() => (value === "" ? focusFirst(boxRef.current) : onOwnText(value))}>
                    Only here, as my own text
                  </Button>
                ) : null}
                {onBox ? (
                  <Button variant="ghost" onClick={onBox}>
                    Go to its box
                  </Button>
                ) : null}
                {masked && onOwnText ? <p className="live-pop-from">The document prints the full number. To write your own here, type the number first.</p> : null}
              </>
            ) : null}
          </form>
        )}
      </div>
    </OverlayPortal>
  );
}
