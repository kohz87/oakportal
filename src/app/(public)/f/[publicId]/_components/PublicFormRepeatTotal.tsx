"use client";

import { useEffect, useRef, useState } from "react";
import { sumEntryTotal } from "@/server/forms/repeat/sum-entry-total";
import { readTotalControls } from "./read-total-controls";
import { repeatTotalValues } from "./repeat-total-values";

export interface PublicFormRepeatTotalProps {
  startKey: string;
  fieldKey: string;
  label: string;
  suffix: string;
  target: number | null;
  initial: string;
}

// The running total of a repeating section. The first text comes from the server, so it is right with no script. With a script,
// it follows the entries as the person types: any input or change in the form recomputes it from the enabled controls.
export function PublicFormRepeatTotal({ fieldKey, label, suffix, target, initial }: PublicFormRepeatTotalProps) {
  const [total, setTotal] = useState(initial);
  const anchor = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const form = anchor.current?.closest("form");
    if (!form) return;
    const recompute = () => {
      const controls = Array.from(form.querySelectorAll("input, select, textarea")) as HTMLInputElement[];
      const values = repeatTotalValues(readTotalControls(controls), fieldKey);
      setTotal(sumEntryTotal(values, target).total);
    };
    form.addEventListener("input", recompute);
    form.addEventListener("change", recompute);
    return () => {
      form.removeEventListener("input", recompute);
      form.removeEventListener("change", recompute);
    };
  }, [fieldKey, target]);

  const off = sumEntryTotal([total], target).matches === false;
  return (
    <p ref={anchor} className={"pub-rep-total" + (off ? " is-off" : "")} aria-live="polite">
      {label}: {total}
      {suffix}
      {off ? (
        <>
          {" "}
          This should add up to {target}
          {suffix}.
        </>
      ) : null}
    </p>
  );
}
