// The edits of step 3: place, change, duplicate, copy to all pages and nudge. Each reads the latest fields, so keys never save an older list.
import type { WizardControls } from "../_components/wizard-controls";
import { copyFieldToAllPages } from "./copy-field-to-all-pages";
import { duplicateField } from "./duplicate-field";
import type { FieldRect } from "./field-rect";
import { freeFieldRect } from "./free-field-rect";
import { fieldPresetFor } from "./field-preset-for";
import { moveRect } from "./move-rect";
import { placeField } from "./place-field";
import { placeRect } from "./place-rect";
import { replaceField } from "./replace-field";
import type { WizardField } from "./wizard-types";

const MAX_FIELDS = 1000;
// The side columns are far enough out that a signature box, the widest, clears one in the middle.
const CENTRE_COLUMNS = [0.5, 0.17, 0.83];
// From the middle of the page down to the bottom, then up from the middle to the top, one hundredth at a time.
const CENTRE_ROWS = [...Array.from({ length: 51 }, (_, i) => (50 + i) / 100), ...Array.from({ length: 50 }, (_, i) => (49 - i) / 100)];

export interface FieldEdits {
  placeAt: (rect: FieldRect) => void;
  placeCentre: () => void;
  patchSelected: (change: Partial<WizardField>, save: boolean) => void;
  duplicate: () => void;
  // How many copies were added; null when nothing could be tried.
  copyToAllPages: () => number | null;
  nudge: (dx: number, dy: number) => void;
  endNudge: () => void;
}

export function fieldEdits(ctl: WizardControls, at: { documentId: string; page: number; pageCount: number; signerId: string | null }): FieldEdits {
  const fieldsNow = () => ctl.latestFields();
  const selected = (): WizardField | null => fieldsNow().find((field: WizardField) => field.key === ctl.state.selectedFieldKey) ?? null;

  const placeAt = (rect: FieldRect) => {
    const tool = ctl.state.tool;
    if (tool === null) return;
    if (!at.signerId) {
      ctl.setError("Pick a signer first");
      return;
    }
    const field = placeField({
      pointX: rect.x + rect.width / 2,
      pointY: rect.y + rect.height / 2,
      kind: tool,
      documentId: at.documentId,
      page: at.page,
      signerId: at.signerId,
    });
    ctl.update({ selectedFieldKey: field.key, activeSignerId: at.signerId });
    ctl.setFields([...fieldsNow(), field], true);
  };

  return {
    placeAt,

    // The centre of the page or, when a field is there, the next clear spot: lower down the middle, then to either side.
    placeCentre: () => {
      const tool = ctl.state.tool;
      if (tool === null) return;
      const size = fieldPresetFor(tool);
      const spots = CENTRE_COLUMNS.flatMap((centreX) => CENTRE_ROWS.map((centreY) => placeRect(centreX, centreY, size)));
      placeAt(freeFieldRect(fieldsNow(), at, spots) ?? placeRect(0.5, 0.5, size));
    },

    patchSelected: (change, save) => {
      const field = selected();
      if (!field) return;
      ctl.setFields(replaceField(fieldsNow(), field.key, change), save);
    },

    duplicate: () => {
      const field = selected();
      if (!field) return;
      const copy = duplicateField(field, fieldsNow());
      ctl.update({ selectedFieldKey: copy.key });
      ctl.setFields([...fieldsNow(), copy], true);
    },

    copyToAllPages: () => {
      const field = selected();
      if (!field) return null;
      const fields = fieldsNow();
      const copies = copyFieldToAllPages(fields, field, at.pageCount);
      if (fields.length + copies.length > MAX_FIELDS) {
        ctl.setError("That would be more than 1,000 fields.");
        return null;
      }
      if (copies.length === 0) return 0;
      ctl.setFields([...fields, ...copies], true);
      return copies.length;
    },

    // Arrow keys move the selected field; the move is saved once, by endNudge.
    nudge: (dx, dy) => {
      const field = selected();
      if (!field) return;
      ctl.setFields(replaceField(fieldsNow(), field.key, { rect: moveRect(field.rect, dx, dy) }), false);
    },

    endNudge: () => {
      ctl.setFields(fieldsNow(), true);
    },
  };
}
