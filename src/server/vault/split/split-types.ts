// One page range of a split, 1-based and inclusive.
export interface PageRange {
  from: number;
  to: number;
}

export interface SplitVaultDocumentResult {
  originalId: string;
  partIds: string[];
}
