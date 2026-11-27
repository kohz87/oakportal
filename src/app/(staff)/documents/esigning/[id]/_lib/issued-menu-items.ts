import { formatDateTime } from "@/lib/time/format";
import type { IssuedMenuItem } from "../_components/IssuedDocumentsMenu";
import { artifactKindLabel } from "./artifact-kind-label";
import type { EnvelopeView } from "./envelope-types";

// One menu entry per issued file (signed copy or certificate), with its version, date and size.
export function issuedMenuItems(envelope: EnvelopeView): IssuedMenuItem[] {
  return envelope.artifacts.map((artifact) => ({
    id: artifact.id,
    label: artifactKindLabel(artifact.kind) + " · version " + artifact.version,
    title: formatDateTime(artifact.createdAt) + " · " + Math.max(1, Math.round(artifact.byteSize / 1024)) + " KB",
    href: "/documents/esigning/" + envelope.id + "/artifacts/" + artifact.id + "/file",
  }));
}
