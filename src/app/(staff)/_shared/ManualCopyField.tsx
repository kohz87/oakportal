"use client";

import { useEffect, useRef } from "react";

// Shown when copying failed: the text sits in a read-only box, already selected, so Ctrl C finishes the job.
export function ManualCopyField({ text, label }: { text: string; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
    // iOS ignores select() on a read-only box; the range selects it there.
    ref.current?.setSelectionRange(0, text.length);
  }, [text]);
  return <input ref={ref} className="input" readOnly aria-label={label} value={text} onFocus={(e) => e.currentTarget.setSelectionRange(0, text.length)} />;
}
