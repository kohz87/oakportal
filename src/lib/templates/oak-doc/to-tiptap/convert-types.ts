import type { ListForm, ListMark } from "@/lib/templates/block-look/block-look-types";
import type { Element } from "domhandler";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import type { FontKey } from "@/lib/templates/letter/document-fonts";
import type { OfficerPost } from "@/lib/templates/repeats/officer-posts";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { WordDefaults } from "./read-word-defaults";
import type { WordTableStyle } from "./read-word-table-styles";
import type { WordSpacing } from "./word-spacing";
import type { ConversionNote, ConvertedField } from "./conversion-report-schema";

// The list of people (or resolutions) some blocks are repeated for. id tells two lists with the same tag apart.
export type RepeatRef = { id: number; kind: SectionRepeat; tag: string; name: string; posts?: OfficerPost[] };

// Where the converter is: what the blocks it finds depend on.
export type Scope = { rule: OakDocCondition | null; repeat: RepeatRef | null; inCell: boolean };

// A list paragraph: its list, depth and number (for a numbered one). list is null for a bullet typed as text. form: how its number is written.
export type ListRef = { list: string | null; ordered: boolean; level: number; number: number; form?: string };
// How the bullet or number of a line stands before it: what follows it and how it is aligned; mark: the bullet, null for one we have not. form: the numbers, where they are not 1., 2., 3. signs: how many letters and signs
// the longest of them has.
export type ListPlace = { after: string; align: string; mark: ListMark | null; form?: ListForm; signs: number };

// One converted block and what it depends on.
export type Block = Pick<Scope, "rule" | "repeat"> & { node: TiptapNode; list: ListRef | null; breakBefore: boolean; breakAfter: boolean; place: string };

export type WordStyle = { heading: number | null; marks: ReadonlySet<string>; numbering: { list: string; level: number } | null; spacing: WordSpacing };
// How one paragraph is set in Word, kept until the page it stands on is known. known: whether the file says anything of its spacing. mark: the font and size of the mark at its end,
// which an empty paragraph is as high as. isRoom: an empty line that stands by itself between two sections. listed: for a line of a list.
export type WordFormat = { spacing: WordSpacing; known: boolean; style: string; mark: { font: FontKey | null; pt: number | null }; place: string; isRoom?: true; listed?: ListPlace };
// properties: where its lines stand. after: what follows the number or bullet ("tab", "space", "nothing"). align: how the number stands at its place.
// counter: what the numbers are counted by; lists of one definition go on from each other, unless a list says to start again (restart).
export type WordNumberLevel = { format: string; text: string; start: number; counter: string; restart: boolean; properties: Element | undefined; after: string; align: string };

// What one conversion reads from and writes down as it goes.
export type Converter = {
  definitions: ReadonlyMap<string, OakDocCondition>;
  styles: ReadonlyMap<string, WordStyle>;
  // What text has before any style; null for a file without styles.
  defaults: WordDefaults | null;
  // The spacing of each paragraph with words in it, outside tables and in them; null: the file says nothing about it.
  spacings: (WordSpacing | null)[];
  cellSpacings: (WordSpacing | null)[];
  // How each paragraph of the new template was set, by its node.
  formats: Map<TiptapNode, WordFormat>;
  // How the file is laid out (read-word-compat.ts), and how wide its text is, in twentieths of a point.
  addsSpaces: boolean;
  insideIndent: boolean;
  squeezes: boolean;
  textWidth: number;
  // How far apart the stops are that a tab goes to without one of its own, in twentieths of a point.
  tabStep: number;
  tableStyles: ReadonlyMap<string, WordTableStyle>;
  // The style of the table being read, which can set the spacing of its text.
  tableStyle: string;
  numbering: ReadonlyMap<string, readonly WordNumberLevel[]>;
  links: ReadonlyMap<string, string>;
  notes: ConversionNote[];
  // The controls that are in the new template or in the report. The rest are reported at the end, so none disappears.
  accounted: Set<Element>;
  // Each condition and list that was carried, to find any that turned out to hold no text.
  entered: { tag: string; rule: OakDocCondition | null; repeat: number | null; place: string }[];
  fields: Map<string, ConvertedField>;
  // What each counter has reached, by depth, and the depths of lists ("7|0") that have started again as they say they do.
  counters: Map<string, number[]>;
  restarted: Set<string>;
  // Set while the layout inside an agreement slot is read: the place each of its fields becomes. No other field may stand there.
  layout?: ReadonlyMap<string, string>;
  tables: number;
  // How many tables were cut in pieces.
  cuts: number;
  repeats: number;
  // The text or table row being read, for the report.
  place: string;
};
