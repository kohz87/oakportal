import { readAcraRefusedDrops } from "@/server/acra/sync/read-acra-refused-drops";
import type { AcraSyncSnapshot } from "./describe-acra-sync";

// The counts behind a sync that was refused for a drop in records, one sentence for every drop (the whole register, and each dataset that
// fell, down to none kept), or null when the last run was not refused (or a sync is running, which clears it).
// This is also what decides whether the page offers "Accept the smaller register".
export function describeAcraRefusal(state: AcraSyncSnapshot | null): string | null {
  const drops = readAcraRefusedDrops(state?.refusedDrops);
  if (drops.length === 0) return null;
  return drops
    .map((drop) => (drop.dataset ? "Dataset " + drop.dataset + " had " : "The register on file had ") + drop.previous.toLocaleString("en-SG") + " records; the download kept " + drop.kept.toLocaleString("en-SG") + ".")
    .join(" ");
}
