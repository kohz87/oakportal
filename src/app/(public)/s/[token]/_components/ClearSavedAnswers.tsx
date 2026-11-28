"use client";

import { useEffect } from "react";
import { savedAnswersKey } from "../_lib/saved-answers-key";

// Once the signer is done, the answers and signature kept in this tab for a failed attempt are removed.
export function ClearSavedAnswers({ token }: { token: string }) {
  useEffect(() => {
    try {
      sessionStorage.removeItem(savedAnswersKey(token));
    } catch {
      // Nothing to clear.
    }
  }, [token]);
  return null;
}
