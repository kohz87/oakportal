import { Icon } from "@/components/ui";
import type { ListedDocument } from "@/server/esigning/load-envelope-document-list";

// The files of an envelope in the documents layer. A file this person may open is a link that opens in a new tab through the
// envelope's file or artifact route; one they may not is listed with the reason and no link.
export function DocumentList({
  envelopeId,
  documents,
}: {
  envelopeId: string;
  documents: ListedDocument[];
}) {
  return (
    <>
      {documents.map((document) =>
        document.blocked ? (
          <span
            key={document.id}
            className="esg-layer-item"
            title={document.name}
          >
            <Icon name="docs" size={16} />
            <span>{document.name}</span>
            <span className="esg-muted-small">{document.blocked}</span>
          </span>
        ) : (
          <a
            key={document.id}
            className="esg-layer-item"
            href={
              "/documents/esigning/" +
              envelopeId +
              (document.artifactId
                ? "/artifacts/" + document.artifactId + "/file?inline=1"
                : "/documents/" + document.id + "/file")
            }
            target="_blank"
            rel="noopener"
            title={document.name}
          >
            <Icon name="docs" size={16} />
            <span>{document.name}</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ),
      )}
    </>
  );
}
