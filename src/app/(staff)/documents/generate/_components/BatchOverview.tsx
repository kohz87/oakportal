"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useElementWidth } from "@/components/ui/use-element-width";
import type { DocumentAt } from "../_lib/document-at";
import type { DocumentState } from "../_lib/document-state";
import { nextCell } from "../_lib/next-cell";
import { overviewText } from "../_lib/overview-text";
import { useOverviewOpen } from "../_lib/use-overview-open";
import { OverviewCell } from "./OverviewCell";

export interface BatchOverviewProps {
  companyIds: readonly string[];
  templateIds: readonly string[];
  companyName: (id: string) => string;
  templateName: (id: string) => string;
  stateOf: (at: DocumentAt) => DocumentState;
  /** The document on the screen. */
  at: DocumentAt;
  onGo: (at: DocumentAt, state: DocumentState) => void;
}

// The least room a column of the table has. With less, it is a list.
const COLUMN = 170;
const FEW = 3;
// With more documents or companies than this it would push the document down the page, and take a press of Tab for each: it starts folded, and the arrow keys go through it.
const MANY = 12;
const MANY_ROWS = 3;

// Every document of the batch at a glance: a row for each company and a column for each document, or a list of the companies where the columns have no room. Names are whole, and a press goes to the
// very document and what is missing in it. It starts folded where the tabs say it all, in a big batch and in a small window, with the counts in its line, and stays as somebody left it. One
// document alone has none.
export function BatchOverview({ companyIds, templateIds, companyName, templateName, stateOf, at, onGo }: BatchOverviewProps) {
  const box = useRef<HTMLDivElement>(null);
  const width = useElementWidth(box);
  const heading = useId();
  const count = companyIds.length * templateIds.length;
  const isBig = count > MANY || companyIds.length > MANY_ROWS;
  const [isOpen, setOpen] = useOverviewOpen({ isBig, isWorthIt: companyIds.length > 1 || templateIds.length > FEW, tableWidth: COLUMN * (templateIds.length + 1), listRows: count + companyIds.length });
  const [stop, setStop] = useState<number | null>(null);
  if (count < 2) return null;
  const isTable = width === 0 ? templateIds.length <= FEW : width >= COLUMN * (templateIds.length + 1);
  const shown = companyIds.indexOf(at.companyId) * templateIds.length + templateIds.indexOf(at.templateId);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const cells = [...event.currentTarget.querySelectorAll<HTMLElement>(".ov-cell")];
    const next = nextCell(event.key, { at: cells.indexOf(event.target as HTMLElement), count, columns: isTable ? templateIds.length : 1 });
    if (next === null) return;
    event.preventDefault();
    cells[next]?.focus();
  };
  const cell = (companyId: string, templateId: string, isNamed: boolean) => {
    const one = { companyId, templateId };
    const state = stateOf(one);
    const index = companyIds.indexOf(companyId) * templateIds.length + templateIds.indexOf(templateId);
    return <OverviewCell document={templateName(templateId)} company={companyName(companyId)} isNamed={isNamed} state={state} isShown={index === shown} isStop={!isBig || index === (stop ?? shown)} onFocus={() => setStop(index)} onGo={() => onGo(one, state)} />;
  };
  return (
    <details className="card overview" open={isOpen}>
      <summary
        onClick={(event) => {
          event.preventDefault();
          setOpen(!isOpen);
        }}
      >
        <h2 id={heading}>All documents</h2>
        <span className="s">{overviewText(companyIds.flatMap((companyId) => templateIds.map((templateId) => stateOf({ companyId, templateId }))))}</span>
      </summary>
      <div ref={box} {...(isBig ? { onKeyDown } : {})}>
        {!isOpen ? null : isTable ? (
          <table className="ov-table" aria-labelledby={heading} {...(isBig ? { role: "grid" } : {})}>
            <thead>
              <tr>
                <th scope="col">Company</th>
                {templateIds.map((id) => (
                  <th key={id} scope="col">
                    {templateName(id)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {companyIds.map((companyId) => (
                <tr key={companyId}>
                  <th scope="row">{companyName(companyId)}</th>
                  {templateIds.map((templateId) => (
                    <td key={templateId}>{cell(companyId, templateId, false)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <ul className="ov-list" aria-labelledby={heading}>
            {companyIds.map((companyId) => (
              <li key={companyId}>
                <h3>{companyName(companyId)}</h3>
                <ul>
                  {templateIds.map((templateId) => (
                    <li key={templateId}>{cell(companyId, templateId, true)}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
