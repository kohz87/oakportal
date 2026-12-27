import { sightBand } from "./sight-band";

type Edges = { top: number; right: number; bottom: number; left: number };

// For editorProps: how near the cursor may come to the top and the foot of the window before the page scrolls, and where it stands then. It stays clear of the toolbar and the bar with Publish, which are measured each time.
export function scrollEdges(): { scrollThreshold: Edges; scrollMargin: Edges } {
  const edges = (room: number): Edges => ({
    get top() {
      return sightBand().top + room;
    },
    get bottom() {
      return window.innerHeight - sightBand().bottom + room;
    },
    left: 0,
    right: 0,
  });
  return { scrollThreshold: edges(8), scrollMargin: edges(24) };
}
