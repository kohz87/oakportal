import type { VariantSnapshot, PlaceholderRef } from "./variant-snapshot-types";

// The catalog columns an item pins. Written when the item is new or its variant changes.
export type SnapshotColumns = {
  serviceVariantId: string;
  variantVersion: number;
  familyNameSnapshot: string;
  variantNameSnapshot: string;
  serviceCadence: VariantSnapshot["serviceCadence"];
  customCadenceLabel: string | null;
  sowPartialId: string;
  partialVersion: number;
  partialContentSnapshot: string;
  partialPlaceholdersSnapshot: PlaceholderRef[];
  partialDependencySnapshot: never[];
};

export function snapshotColumns(snapshot: VariantSnapshot): SnapshotColumns {
  return {
    serviceVariantId: snapshot.variantId,
    variantVersion: snapshot.variantVersion,
    familyNameSnapshot: snapshot.familyName,
    variantNameSnapshot: snapshot.variantName,
    serviceCadence: snapshot.serviceCadence,
    customCadenceLabel: snapshot.customCadenceLabel,
    sowPartialId: snapshot.partialId,
    partialVersion: snapshot.partialVersion,
    partialContentSnapshot: snapshot.partialContent,
    partialPlaceholdersSnapshot: snapshot.placeholders,
    partialDependencySnapshot: [],
  };
}
