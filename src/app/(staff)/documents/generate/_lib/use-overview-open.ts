import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { defaultStorage } from "@/components/ui/default-storage";

const KEY = "oakportal.generate.documents.";
// What of the window's width is not the overview's, how high the page is around the table with 250 px of the paper between its toolbar and the bar at the foot, and the most a row of the table, or a line of the list, takes.
const BESIDE = 260;
const AROUND = 900;
const ROW = 60;

// Whether the overview of a batch shows all it has: as this person left it last, for one company, a big batch and a small one apart. Else the documents of one company show, for they are the only way from one
// to another; and of several companies all, where the window shows some of the paper under it when the page opens, until somebody goes to a document from it (went).
export function useOverviewOpen({ isBig, isOneCompany, tableWidth, tableRows, listRows }: { isBig: boolean; isOneCompany: boolean; tableWidth: number; tableRows: number; listRows: number }): { isOpen: boolean; setOpen: (next: boolean) => void; went: () => void } {
  const key = KEY + (isOneCompany ? "one" : isBig ? "big" : "small");
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const [isLeft, setLeft] = useState(false);
  // Read when the page opens; nobody else changes them.
  const never = useCallback(() => () => undefined, []);
  const kept = useSyncExternalStore(never, () => defaultStorage()?.getItem(key) ?? null, () => null);
  // Asked once: a keyboard that opens on the glass makes the window lower, and folds nothing.
  const room = useRef<boolean | null>(null);
  const hasRoom = useSyncExternalStore(never, () => (room.current ??= window.innerWidth >= 1000 && window.innerHeight >= AROUND + ROW * (window.innerWidth - BESIDE >= tableWidth ? tableRows + 1 : listRows)), () => false);
  return {
    isOpen: chosen[key] ?? (kept === null ? isOneCompany || (hasRoom && !isBig && !isLeft) : kept === "open"),
    setOpen: (next) => {
      setChosen((all) => ({ ...all, [key]: next }));
      try {
        defaultStorage()?.setItem(key, next ? "open" : "folded");
      } catch {
        // A full or blocked storage: it is remembered as long as the page is open.
      }
    },
    went: () => setLeft(true),
  };
}
