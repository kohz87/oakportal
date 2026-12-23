import { AlignmentType, LevelFormat, type ILevelsOptions } from "docx";
import { LIST_BRACKETS, type ListForm } from "@/lib/templates/block-look/block-look-types";
import type { ListRegistry, OrderedListEntry } from "./types";

const BULLETS = ["•", "◦", "▪"];
const FORMATS = [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN];
const NUMBERS: Record<ListForm["numbers"], (typeof LevelFormat)[keyof typeof LevelFormat]> = { decimal: LevelFormat.DECIMAL, "lower-alpha": LevelFormat.LOWER_LETTER, "upper-alpha": LevelFormat.UPPER_LETTER, "lower-roman": LevelFormat.LOWER_ROMAN, "upper-roman": LevelFormat.UPPER_ROMAN };

// The list numbering definitions: one for bullets and one for each numbered list in the document.
export function numberingConfig(registry: ListRegistry) {
  const levels = (make: (level: number) => Partial<ILevelsOptions>): ILevelsOptions[] =>
    Array.from({ length: 6 }, (_, level) => ({
      level,
      alignment: AlignmentType.LEFT,
      ...make(level),
      style: { paragraph: { indent: { left: 540 * (level + 1), hanging: 360 } } },
    })) as ILevelsOptions[];
  const ownLevels = ({ start }: OrderedListEntry, { bullet, form, leftTwips, hangTwips }: NonNullable<OrderedListEntry["own"]>): ILevelsOptions[] =>
    Array.from({ length: 6 }, (_, level) => ({
      level,
      alignment: AlignmentType.LEFT,
      ...(bullet ? { format: LevelFormat.BULLET, text: bullet } : { format: NUMBERS[form?.numbers ?? "decimal"], text: LIST_BRACKETS[form?.around ?? "stop"].join("%" + (level + 1)), start }),
      style: { paragraph: { indent: { left: leftTwips, hanging: hangTwips } } },
    }));
  return [
    { reference: "ul", levels: levels((level) => ({ format: LevelFormat.BULLET, text: BULLETS[level % 3] })) },
    ...registry.ordered.map((entry) => ({
      reference: entry.reference,
      levels: entry.own ? ownLevels(entry, entry.own) : levels((level) => ({ format: FORMATS[level % 3], text: "%" + (level + 1) + ".", start: entry.start })),
    })),
  ];
}
