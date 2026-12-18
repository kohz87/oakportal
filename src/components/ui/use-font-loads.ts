"use client";

import { useEffect, useState } from "react";

/** Counts the times web fonts finish loading, so something measured with a fallback font can be measured again. */
export function useFontLoads(): number {
  const [loads, setLoads] = useState(0);
  useEffect(() => {
    const fonts = document.fonts;
    if (!fonts) return;
    const count = () => setLoads((value) => value + 1);
    fonts.addEventListener("loadingdone", count);
    return () => fonts.removeEventListener("loadingdone", count);
  }, []);
  return loads;
}
