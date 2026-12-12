import type { CompletedFileInput } from "./completed-files";

const VERSIONED_KINDS = ["SIGNED_DOCUMENT", "DOCUMENT_WITH_CERTIFICATE", "CERTIFICATE"];

// The envelope's current version, when some versioned file has it; otherwise null (each file then takes its highest version).
export function currentArtifactVersion(input: CompletedFileInput): number | null {
  const current = input.currentArtifactVersion;
  if (current === null) return null;
  return input.artifacts.some((a) => VERSIONED_KINDS.includes(a.kind) && a.version === current) ? current : null;
}
