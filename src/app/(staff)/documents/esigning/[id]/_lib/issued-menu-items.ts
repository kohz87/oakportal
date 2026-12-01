import { formatDateTime } from "@/lib/time/format";
import type { IssuedMenuItem } from "../_components/issued-menu-item";
import { artifactKindLabel } from "./artifact-kind-label";
import type { EnvelopeView } from "./envelope-types";

const NAME_LIMIT = 40;

// One menu entry per issued file (signed copy or certificate): what it is, the document it belongs to by name, and its
// version, with the date and size in the tooltip. Without the name, several signed copies would read the same.
export function issuedMenuItems(envelope: EnvelopeView): IssuedMenuItem[] {
  return envelope.artifacts.map((artifact) => {
    const name = envelope.documents.find((document) => document.id === artifact.documentId)?.fileName;
    const shown = name && name.length > NAME_LIMIT ? name.slice(0, NAME_LIMIT - 1) + "…" : name;
    return {
      id: artifact.id,
      label: artifactKindLabel(artifact.kind) + (shown ? " · " + shown : "") + " · version " + artifact.version,
      title: (name ? name + " · " : "") + formatDateTime(artifact.createdAt) + " · " + Math.max(1, Math.round(artifact.byteSize / 1024)) + " KB",
      href: "/documents/esigning/" + envelope.id + "/artifacts/" + artifact.id + "/file",
    };
  });
}
