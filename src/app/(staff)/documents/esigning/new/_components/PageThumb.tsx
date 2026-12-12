"use client";

// One page thumbnail for step 3: drawn from the PDF once it is near the screen, with its fields marked in the signers' colours.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { countNoun } from "@/lib/labels/count-noun";
import type { PageMark } from "../_lib/page-marks";
import { renderPdfPage } from "./render-pdf-page";
import { useNearView } from "./use-near-view";

export interface PageThumbProps {
  src: string;
  page: number;
  current: boolean;
  marks: readonly PageMark[];
  onPage: (page: number) => void;
}

type ThumbState = "loading" | "done" | "error";

export function PageThumb({ src, page, current, marks, onPage }: PageThumbProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const holder = useRef<HTMLSpanElement>(null);
  const near = useNearView(holder);
  const [state, setState] = useState<ThumbState>("loading");
  // Pressing a thumbnail that failed draws it again.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!near || !canvas.current) return;
    let stopped = false;
    const job = renderPdfPage(src, page, canvas.current, 160);
    job.done.then(
      (size) => {
        if (!stopped && size) setState("done");
      },
      () => {
        if (!stopped) setState("error");
      },
    );
    return () => {
      stopped = true;
      job.cancel();
    };
  }, [near, src, page, attempt]);

  const fieldCount = marks.length;
  const label =
    "Page " + page + (fieldCount > 0 ? ", " + countNoun(fieldCount, "field") : "") + (state === "error" ? ", could not be drawn. Press to try again" : "");

  return (
    <button
      type="button"
      className={"esg-thumb" + (current ? " on" : "")}
      aria-current={current ? "page" : undefined}
      aria-label={label}
      title={label}
      onClick={() => {
        if (state === "error") {
          setState("loading");
          setAttempt(attempt + 1);
        }
        onPage(page);
      }}
    >
      <span className={"esg-thumb-page" + (state === "done" ? "" : " wait")} ref={holder}>
        <canvas ref={canvas} aria-hidden="true" />
        {marks.map((mark) => (
          <i
            key={mark.key}
            className="esg-thumb-mark"
            style={
              {
                "--x": mark.rect.x * 100 + "%",
                "--y": mark.rect.y * 100 + "%",
                "--w": mark.rect.width * 100 + "%",
                "--h": mark.rect.height * 100 + "%",
                "--c": mark.colour,
              } as CSSProperties
            }
          />
        ))}
        <span className="esg-thumb-state" title={state === "error" ? "This page could not be drawn" : undefined}>
          {state === "loading" ? "…" : state === "error" ? "!" : null}
        </span>
      </span>
      <b>{page}</b>
    </button>
  );
}
