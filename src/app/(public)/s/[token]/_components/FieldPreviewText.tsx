"use client";

import { useEffect, useState } from "react";
import { previewLines, type PreviewLine } from "../_lib/preview-lines";

// The typed answer drawn inside its box. Nothing is drawn until the page size is known; the browser measures with
// Helvetica or Arial (the server stays the authority).
export function FieldPreviewText(props: { value: string; width: number; height: number }) {
  const { value, width, height } = props;
  const [lines, setLines] = useState<PreviewLine[]>([]);

  useEffect(() => {
    const context = document.createElement("canvas").getContext("2d");
    if (context) context.font = "100px Helvetica, Arial, sans-serif";
    const measure = (text: string, size: number) => (context ? context.measureText(text).width * (size / 100) : [...text].length * size * 0.5);
    setLines(previewLines(value, width, height, measure));
  }, [value, width, height]);

  return (
    <>
      {lines.map((line, i) => (
        <span key={i} aria-hidden="true" className={line.over ? "sgn-type over" : "sgn-type"} style={line.style}>
          {line.text}
        </span>
      ))}
    </>
  );
}
