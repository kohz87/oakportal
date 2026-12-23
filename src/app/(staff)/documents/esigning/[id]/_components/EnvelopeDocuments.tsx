"use client";

import { useState } from "react";
import { ButtonLink, MoreMenu } from "@/components/ui";
import type { DocumentTab } from "@/components/ui/document-tab-types";
import { DocumentTabs } from "@/components/ui/DocumentTabs";
import { GeneratedPdfPreview } from "../../../generated/[id]/_components/GeneratedPdfPreview";
import type { DocumentRow } from "../_lib/document-rows";

const PANEL = "envelope-document";

// The documents of an envelope as tabs, and the pages of the chosen one in the page itself. Only that one is loaded. Until somebody chooses, it is the certificate once there is one, else the first.
export function EnvelopeDocuments({ rows, tabs }: { rows: readonly DocumentRow[]; tabs: readonly DocumentTab[] }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const row = rows.find(({ key }) => key === chosen) ?? rows.find(({ certificate }) => certificate) ?? rows[0]!;
  return (
    <div>
      <DocumentTabs documents={tabs} current={row.key} panelId={PANEL} onSelect={setChosen} />
      <div id={PANEL} role="tabpanel" aria-labelledby={"doc-tab-" + row.key} className="card doc-panel esg-pages">
        <div className="card-h">
          <div className="esg-pages-name">
            <b>{row.name}</b>
            {row.detail ? <span className="s">{row.detail}</span> : null}
          </div>
          <span className="acts">
            <ButtonLink href={row.downloadHref} size="sm" icon="download" prefetch={false} aria-label={"Download " + row.name}>
              Download
            </ButtonLink>
            <MoreMenu label={"More for " + row.name}>
              {(close) => (
                <>
                  <a href={row.previewHref} target="_blank" rel="noreferrer" onClick={close}>
                    Open in a new tab
                  </a>
                  {row.originalHref ? (
                    <a href={row.originalHref} download onClick={close}>
                      Download the original
                    </a>
                  ) : null}
                </>
              )}
            </MoreMenu>
          </span>
        </div>
        <GeneratedPdfPreview key={row.previewHref} src={row.previewHref} />
      </div>
    </div>
  );
}
