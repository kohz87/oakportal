export interface PlacedRect {
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
}

export interface SignerBlock {
  signature: PlacedRect;
  date: PlacedRect;
}

const TOP = 0.56;
const BOTTOM = 0.94;
const MAX_SLOT = 0.1;

// The signature block on the last page: one row per signer, stacked from the top of the block, fractions of the page.
export function autoPlaceLayout(signerCount: number): SignerBlock[] {
  if (signerCount <= 0) return [];
  const slot = Math.min(MAX_SLOT, (BOTTOM - TOP) / signerCount);
  const height = Math.round(slot * 0.6 * 10000) / 10000;
  const rows: SignerBlock[] = [];
  for (let index = 0; index < signerCount; index += 1) {
    const y = Math.round((TOP + index * slot) * 10000) / 10000;
    rows.push({
      signature: { xPercent: 0.08, yPercent: y, widthPercent: 0.4, heightPercent: height },
      date: { xPercent: 0.55, yPercent: y, widthPercent: 0.25, heightPercent: height },
    });
  }
  return rows;
}
