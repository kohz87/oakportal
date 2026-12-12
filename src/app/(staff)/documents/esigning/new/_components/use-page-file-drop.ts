"use client";

import { useEffect, useRef, useState } from "react";
import { shouldTakeDrop } from "../_lib/should-take-drop";

// Takes files dropped anywhere on the page. Every file drag is stopped so the browser never opens the file; the drop is kept only when not busy.
// Returns true while files are dragged over the window.
export function usePageFileDrop(input: { busy: boolean; onFiles: (files: File[]) => void }): boolean {
  const [over, setOver] = useState(false);
  const latest = useRef(input);
  useEffect(() => {
    latest.current = input;
  });

  useEffect(() => {
    let depth = 0;
    const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes("Files");
    const onEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth += 1;
      setOver(true);
    };
    const onOver = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };
    const onLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setOver(false);
    };
    const onDrop = (event: DragEvent) => {
      const types = Array.from(event.dataTransfer?.types ?? []);
      // Read before preventDefault: a drop another part of the page took (an upload zone) is already marked handled.
      const taken = shouldTakeDrop({ types, defaultPrevented: event.defaultPrevented });
      if (types.includes("Files")) event.preventDefault();
      depth = 0;
      setOver(false);
      if (!taken || latest.current.busy || !event.dataTransfer) return;
      latest.current.onFiles(Array.from(event.dataTransfer.files));
    };
    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragover", onOver);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  return over;
}
