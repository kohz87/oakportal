import { Card, EmptyState, ListRow } from "@/components/ui";
import type { EnvelopeView } from "../_lib/envelope-types";

// The documents in the envelope, in order. Each opens its original PDF.
export function DocumentsCard({ envelope }: { envelope: EnvelopeView }) {
  return (
    <Card title="Documents" subtitle="Original PDFs, as they will be signed">
      {envelope.documents.length === 0 ? (
        <EmptyState title="No documents yet" description="Add a PDF from the vault, generated documents or an upload." />
      ) : (
        <div className="list">
          {envelope.documents.map((document) => (
            <ListRow
              key={document.id}
              title={document.fileName}
              subtitle={
                document.pageCount +
                (document.pageCount === 1 ? " page" : " pages") +
                " · " +
                (document.visibility === "SIGNERS_ONLY" ? "Signers only get the signed copy" : "Everyone gets the signed copy")
              }
              href={"/documents/esigning/" + envelope.id + "/documents/" + document.id + "/file"}
              prefetch={false}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
