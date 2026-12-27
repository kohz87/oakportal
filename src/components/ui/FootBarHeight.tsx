"use client";

import { useEffect, useRef } from "react";

// Publishes how much of the foot of the window the bar it stands in takes, as --foot-h on the page (nav.css): whatever is scrolled into view, by the keyboard, a link or typing, stops above the bar and is never
// under it, however many lines it has. 0px again once the bar is gone.
export function FootBarHeight() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const bar = mark.current?.parentElement;
    if (!bar) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--foot-h", Math.ceil(bar.offsetHeight + (parseFloat(getComputedStyle(bar).bottom) || 0)) + "px");
    publish();
    const watch = new ResizeObserver(publish);
    watch.observe(bar);
    window.addEventListener("resize", publish);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", publish);
      root.style.removeProperty("--foot-h");
    };
  }, []);
  return <span ref={mark} hidden />;
}
