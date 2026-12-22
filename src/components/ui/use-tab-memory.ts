import { useEffect, useState } from "react";
import { readTabMemory } from "./read-tab-memory";
import { writeTabMemory } from "./write-tab-memory";

/**
 * A value that a page keeps while the person moves between pages in this tab (a category, a switch). The first render
 * gives `initial`; the remembered value follows once the page has mounted. `key` comes from useTabKey; without one
 * this is plain page state.
 */
export function useTabMemory<T extends string | number>(key: string | undefined, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    if (key) setValue(readTabMemory(key, initial) ?? initial);
  }, [key, initial]);

  const update = (next: T): void => {
    if (key) writeTabMemory(key, next);
    setValue(next);
  };

  return [value, update];
}
