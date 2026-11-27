"use client";

import { useCallback } from "react";
import { useToast } from "@/components/ui";
import { copyText } from "@/lib/browser/copy-text";

// Copies text and says what happened in a toast. On a plain-HTTP address the clipboard API is missing, so copyText uses its
// textarea fallback; if even that is refused, the toast asks for Ctrl C and the caller shows the text to select.
export function useCopyText(): (text: string, doneMessage: string) => Promise<boolean> {
  const { toast } = useToast();
  return useCallback(
    async (text, doneMessage) => {
      const ok = await copyText(text);
      toast(ok ? doneMessage : "Could not copy by itself. Select the text and press Ctrl C.");
      return ok;
    },
    [toast],
  );
}
