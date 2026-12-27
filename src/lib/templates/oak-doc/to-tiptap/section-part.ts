import type { Block } from "./convert-types";

// A run of blocks of a Word file that becomes one section. isRoom: only empty lines, which stand between sections. isHead: a numbered heading, and the part after it prints under it for each person.
export type SectionPart = Pick<Block, "rule" | "repeat"> & { breakBefore: boolean; blocks: Block[]; isRoom?: true; isHead?: true };
