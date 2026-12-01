"use client";

import { useEffect } from "react";

// While the full screen page is open: the page behind does not scroll, and the Ask Score launcher is hidden (the
// stylesheet reads the esg-fs class on the body).
export function useFullScreenLock(): void {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("esg-fs");
    return () => {
      document.body.style.overflow = previous;
      document.body.classList.remove("esg-fs");
    };
  }, []);
}
