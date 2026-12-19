// Types for the AI signature placement: the page text sent to the model, what it answered, and what was checked.
import type { PlacedRect } from "./auto-place-layout";

export interface TextLine {
  x: number;
  y: number;
  text: string;
} // points, top-left origin

export interface PageLines {
  pageNumber: number;
  width: number;
  height: number;
  lines: TextLine[];
}

export interface PlacementProposal {
  document: string;
  signer: string;
  page: number;
  x: number;
  y: number;
}

export type FallbackReason = "NOT_SET_UP" | "NEEDS_DEFAULT" | "UNREADABLE" | "FAILED" | "UNUSABLE" | "NO_TEXT";

// What the AI answered, with the refs it was given. documents holds only the pages sent; signers maps ref to recipient id.
export interface PlacementAnswer {
  proposals: PlacementProposal[];
  documents: ReadonlyMap<string, { id: string; pages: ReadonlyMap<number, { width: number; height: number }> }>;
  signers: ReadonlyMap<string, string>;
}

export interface PlacedBox {
  documentId: string;
  recipientId: string;
  type: string;
  pageNumber: number;
  rect: PlacedRect;
}
