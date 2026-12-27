"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { bringIntoSight } from "@/components/editor/bring-into-sight";
import { findMissingPlace } from "@/components/editor/find-missing-place";
import { focusWrongAnswer } from "../../_live/_lib/focus-wrong-answer";

// Beside what stops a draft: brings the place where the words of a section are missing into sight and selects it, so that somebody can write over it. With inAnswer it goes to the box of the answer, or, for a detail of a person, to where that prints.
export function ShowMissingPlace({ inAnswer = false }: { inAnswer?: boolean }) {
  const [isGone, setIsGone] = useState(false);
  const show = () => {
    if (inAnswer && focusWrongAnswer()) return setIsGone(false);
    const text = [...document.querySelectorAll<HTMLElement>(".ProseMirror")].find((one) => one.isContentEditable);
    const range = text && findMissingPlace(text);
    setIsGone(!range);
    if (!range) return;
    bringIntoSight(range.getBoundingClientRect());
    text.focus({ preventScroll: true });
    getSelection()?.removeAllRanges();
    getSelection()?.addRange(range);
  };
  return (
    <>
      <Button size="sm" onClick={show}>
        {inAnswer ? "Show the answer" : "Show the place"}
      </Button>
      <span role="status">{isGone ? "It is not in the text below any more. Save the document." : ""}</span>
    </>
  );
}
