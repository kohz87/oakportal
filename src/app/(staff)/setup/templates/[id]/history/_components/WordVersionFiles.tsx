import { Card, ListRow } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { formatBytes } from "@/lib/backup/format-bytes";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";

export interface WordVersionFilesProps {
  templateId: string;
  versions: readonly { version: number; contentJson: unknown }[];
}

// In place of the compared wording of a Word template: each version's own Word file, to download and compare in Word.
export function WordVersionFiles({ templateId, versions }: WordVersionFilesProps) {
  return (
    <Card title="Word files" subtitle="Oakportal can't compare Word files word by word. Download both and compare them in Word.">
      <div className="list">
        {versions.map((row) => {
          const file = readOakDocMetadata(row.contentJson);
          return (
            <ListRow
              key={row.version}
              title={"Version " + row.version}
              subtitle={file ? file.fileName + ", " + formatBytes(file.fileSize) : "This version has no Word file."}
              right={
                file ? (
                  <a className={buttonClasses({ size: "sm" })} href={"/setup/templates/" + templateId + "/history/word-file?version=" + row.version} download>
                    Download
                  </a>
                ) : null
              }
            />
          );
        })}
      </div>
    </Card>
  );
}
