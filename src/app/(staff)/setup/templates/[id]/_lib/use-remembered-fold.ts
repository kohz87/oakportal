"use client";

import { useEffect, useState } from "react";
import { defaultStorage } from "@/components/ui/default-storage";

// Whether a card is open, and the way to fold it. What the person chose last is kept in this browser under the key and read once the page is there; until then, and for a card that has to be
// seen (starts "open"), it starts as given. attention: a new value that is not null opens the card, without that counting as the person's choice.
export function useRememberedFold(key: string, starts: "open" | "folded", attention: unknown): [boolean, () => void] {
  const [open, setOpen] = useState(starts === "open");
  const [seen, setSeen] = useState(attention);
  if (attention !== seen) {
    setSeen(attention);
    if (attention) setOpen(true);
  }
  useEffect(() => {
    if (starts === "open") return;
    try {
      if (defaultStorage()?.getItem(key) === "open") setOpen(true);
    } catch {
      // Storage is blocked: the card starts folded.
    }
    // Only when the page opens: a save must not fold or open the card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const toggle = () => {
    setOpen(!open);
    try {
      defaultStorage()?.setItem(key, open ? "folded" : "open");
    } catch {
      // Storage is blocked or full: the choice lasts for this page.
    }
  };
  return [open, toggle];
}
