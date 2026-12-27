"use client";

import { Button } from "@/components/ui";
import type { SeenZoom } from "@/lib/templates/sheets/sheet-zoom";
import { stepZoom } from "@/lib/templates/sheets/step-zoom";
import { useSheetZoom } from "./use-sheet-zoom";

// The size of the pages in an editor: smaller, larger, 100% and Fit width. seen: what is shown now. On a phone the text is laid out for reading, so there is no size to choose.
export function ZoomControl({ seen }: { seen: SeenZoom | null }) {
  const [wish, choose] = useSheetZoom();
  if (!seen || seen.flow) return null;
  const smaller = stepZoom(wish, seen.fit, -1);
  const percent = Math.round(seen.zoom * 100) + "%";
  const larger = stepZoom(wish, seen.fit, 1);
  return (
    <div className="tpl-zoom" role="group" aria-label="Size of the page">
      <Button size="sm" aria-label="Smaller" disabled={smaller === null} onClick={() => smaller !== null && choose(smaller)}>
        −
      </Button>
      <Button size="sm" variant="ghost" className="tpl-zoom-now" aria-label={percent + ", show at 100%"} title="Show at 100%, or as large as there is room" onClick={() => choose(1)}>
        {percent}
      </Button>
      <Button size="sm" aria-label="Larger" disabled={larger === null} onClick={() => larger !== null && choose(larger)}>
        +
      </Button>
      <Button size="sm" aria-pressed={wish === "fit"} onClick={() => choose(wish === "fit" ? 1 : "fit")}>
        Fit width
      </Button>
    </div>
  );
}
