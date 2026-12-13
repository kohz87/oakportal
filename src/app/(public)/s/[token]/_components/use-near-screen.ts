"use client";

import { useEffect, useState, type RefObject } from "react";

// Whether an element is on or near the screen, watched with IntersectionObserver. Without that API (old browsers) it stays true,
// so everything is drawn rather than nothing.
export function useNearScreen(ref: RefObject<Element | null>, rootMargin: string): boolean {
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const element = ref.current;
    if (typeof IntersectionObserver === "undefined" || !element) {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const latest = entries[entries.length - 1];
        if (latest) setNear(latest.isIntersecting);
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return near;
}
