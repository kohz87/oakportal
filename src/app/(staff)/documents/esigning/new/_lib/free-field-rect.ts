// The first of the offered spots that is wholly on the page and clear of every field already on that page.
import type { FieldRect } from "./field-rect";
import { rectsOverlap } from "./rects-overlap";
import type { WizardField } from "./wizard-types";

// New boxes keep this much room around them (a fraction of the page), so they never sit edge to edge.
export const FIELD_GAP = 0.005;

export function freeFieldRect(
  fields: readonly WizardField[],
  at: { documentId: string; page: number },
  spots: readonly FieldRect[],
): FieldRect | undefined {
  const onPage = fields.filter((field) => field.documentId === at.documentId && field.page === at.page);
  return spots.find((spot) => {
    if (spot.x < 0 || spot.y < 0 || spot.x + spot.width > 1 || spot.y + spot.height > 1) return false;
    const room = { x: spot.x - FIELD_GAP, y: spot.y - FIELD_GAP, width: spot.width + FIELD_GAP * 2, height: spot.height + FIELD_GAP * 2 };
    return !onPage.some((field) => rectsOverlap(room, field.rect));
  });
}
