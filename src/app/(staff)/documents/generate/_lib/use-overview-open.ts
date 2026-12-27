import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { defaultStorage } from "@/components/ui/default-storage";

const KEY = "oakportal.generate.overview.";
// What of the window's width is not the overview's, and how many lines it may have as a list, where its columns have no room (tableWidth), with the document still on the first screen.
const BESIDE = 260;
const SHORT_LIST = 5;

// Whether the overview of a batch is open: as this person left it last, for a big batch and a small one apart; else open where it is worth its room, in a window that has it when the page opens.
export function useOverviewOpen({ isBig, isWorthIt, tableWidth, listRows }: { isBig: boolean; isWorthIt: boolean; tableWidth: number; listRows: number }): [boolean, (next: boolean) => void] {
  const key = KEY + (isBig ? "big" : "small");
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  // Read when the page opens; nobody else changes them.
  const never = useCallback(() => () => undefined, []);
  const kept = useSyncExternalStore(never, () => defaultStorage()?.getItem(key) ?? null, () => null);
  // Asked once: a keyboard that opens on the glass makes the window lower, and folds nothing.
  const room = useRef<boolean | null>(null);
  const hasRoom = useSyncExternalStore(never, () => (room.current ??= window.innerWidth >= 1000 && window.innerHeight >= 700 && (window.innerWidth - BESIDE >= tableWidth || listRows <= SHORT_LIST)), () => true);
  return [
    chosen[key] ?? (kept === null ? hasRoom && !isBig && isWorthIt : kept === "open"),
    (next) => {
      setChosen((all) => ({ ...all, [key]: next }));
      try {
        defaultStorage()?.setItem(key, next ? "open" : "folded");
      } catch {
        // A full or blocked storage: it is remembered as long as the page is open.
      }
    },
  ];
}
