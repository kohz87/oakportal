"use client";

import { useEffect, useState } from "react";
import { typedAnswer } from "../_lib/typed-answer";

// The typed answers on the sign page, kept in step with the inputs as the signer types. Starts from the saved values.
export function useTypedAnswers(initial: Record<string, string>): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>(initial);
  useEffect(() => {
    const onInput = (event: Event) => {
      if (!(event.target instanceof HTMLInputElement)) return;
      const answer = typedAnswer(event.target);
      if (answer) setValues((prev) => ({ ...prev, [answer.id]: answer.value }));
    };
    document.addEventListener("input", onInput);
    return () => document.removeEventListener("input", onInput);
  }, []);
  return values;
}
