import { Card, EmptyState, ListRow } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { EnvelopeView } from "../_lib/envelope-types";
import { artifactKindLabel } from "../_lib/artifact-kind-label";

// Signed copies and certificates issued when the envelope completed.
export function IssuedArtifactsCard({ envelope }: { envelope: EnvelopeView }) {
  return (
    <Card title="Issued documents" subtitle="Signed copies and certificates">
      {envelope.artifacts.length === 0 ? (
        <EmptyState title="Nothing issued yet" description="Signed copies and the certificate appear here once every signer has signed." />
      ) : (
        <div className="list">
          {envelope.artifacts.map((artifact) => (
            <ListRow
              key={artifact.id}
              title={artifactKindLabel(artifact.kind) + " · version " + artifact.version}
              subtitle={formatDateTime(artifact.createdAt) + " · " + Math.max(1, Math.round(artifact.byteSize / 1024)) + " KB"}
              href={"/documents/esigning/" + envelope.id + "/artifacts/" + artifact.id + "/file"}
              prefetch={false}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
