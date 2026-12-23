import type { Element } from "domhandler";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { WordDefaults } from "./read-word-defaults";
import type { WordSpacing } from "./word-spacing";
import type { ConversionNote, ConvertedField } from "./conversion-report-schema";

// The list of people (or resolutions) some blocks are repeated for. id tells two lists with the same tag apart.
export type RepeatRef = { id: number; kind: SectionRepeat; tag: string; name: string };

// Where the converter is: what the blocks it finds depend on. officer: the key that stands for the one person of an officers list.
export type Scope = { rule: OakDocCondition | null; repeat: RepeatRef | null; inCell: boolean; officer: { base: string; tag: string } | null };

// A list paragraph: its list, depth and number (for a numbered one). list is null for a bullet typed as text.
export type ListRef = { list: string | null; ordered: boolean; level: number; number: number };

// One converted block and what it depends on.
export type Block = Pick<Scope, "rule" | "repeat"> & { node: TiptapNode; list: ListRef | null; breakBefore: boolean; breakAfter: boolean; place: string };

export type WordStyle = { heading: number | null; marks: ReadonlySet<string>; numbering: { list: string; level: number } | null; spacing: WordSpacing };
// counter: what the numbers are counted by; lists of one definition go on from each other, unless a list says to start again (restart).
export type WordNumberLevel = { format: string; text: string; start: number; counter: string; restart: boolean };

// What one conversion reads from and writes down as it goes.
export type Converter = {
  definitions: ReadonlyMap<string, OakDocCondition>;
  styles: ReadonlyMap<string, WordStyle>;
  // What text has before any style; null for a file without styles.
  defaults: WordDefaults | null;
  // The spacing of each paragraph with words in it, outside tables and in them; null: the file says nothing about it.
  spacings: (WordSpacing | null)[];
  cellSpacings: (WordSpacing | null)[];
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
  repeats: number;
  // The text or table row being read, for the report.
  place: string;
};
