"use client";

import { useState, type InputHTMLAttributes } from "react";
import { TextInput } from "@/components/ui/TextInput";

export type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

/** A password box with a Show / Hide button, so a typing slip can be checked. It is a plain password box until the button is pressed. */
export function PasswordInput(props: PasswordInputProps) {
  const [shown, setShown] = useState(false);
  return (
    <span className="pw-wrap">
      <TextInput {...props} type={shown ? "text" : "password"} />
      <button type="button" className="pw-toggle" aria-pressed={shown} onClick={() => setShown((value) => !value)}>
        {shown ? "Hide" : "Show"}
        <span className="sr-only"> password</span>
      </button>
    </span>
  );
}
