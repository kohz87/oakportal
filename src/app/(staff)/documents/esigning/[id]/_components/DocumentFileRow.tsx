"use client";

import { ButtonLink, Icon, ListRow, MoreMenu } from "@/components/ui";

// One document or finished file: its full name, detail, and Preview, Download and (for a combined file) the original. The name
// sits in its own span so it is never cut to three lines; on a phone the row wraps.
export function DocumentFileRow({
  name,
  detail,
  previewHref,
  downloadHref,
  originalHref,
}: {
  name: string;
  detail: string;
  previewHref: string;
  downloadHref: string;
  originalHref?: string;
}) {
  return (
    <ListRow
      className="esg-file"
      title={
        <span className="esg-file-name">
          <Icon name="docs" size={16} /> {name}
        </span>
      }
      subtitle={detail}
      right={
        <span className="row-acts">
          <ButtonLink href={previewHref} size="sm" target="_blank" rel="noreferrer" prefetch={false} aria-label={"Preview " + name}>
            Preview
          </ButtonLink>
          <ButtonLink href={downloadHref} size="sm" prefetch={false} aria-label={"Download " + name}>
            Download
          </ButtonLink>
          {originalHref ? (
            <MoreMenu label={"More for " + name}>
              {() => (
                <a href={originalHref} download>
                  Download the original
                </a>
              )}
            </MoreMenu>
          ) : null}
        </span>
      }
    />
  );
}
