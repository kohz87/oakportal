import { Icon, type DataColumn } from "@/components/ui";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { EnvelopeListRow } from "./envelope-list-row";
import { CellLink } from "./CellLink";
import { DocumentsButton } from "./DocumentsButton";
import { EmptyCell } from "./EmptyCell";
import { ListStatusPill } from "./ListStatusPill";
import { RowAction } from "./RowAction";
import { SignatureProgress } from "./SignatureProgress";
import { envelopeHref } from "../_lib/envelope-href";

// The columns of the e-signing list, in order. The last one, open, has no header; it is only used when the Envelope column is hidden,
// so the row still has a link to open the envelope.
export function envelopeColumns(
  listHref: string,
): DataColumn<EnvelopeListRow>[] {
  const href = (row: EnvelopeListRow) => envelopeHref(row, listHref);
  return [
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (row) => <ListStatusPill status={row.status} />,
    },
    {
      key: "title",
      label: "Envelope",
      sortable: true,
      // A search match is said in the hover text, not in a second line under the name.
      render: (row) => (
        <span
          className="esg-tip"
          title={row.matched ? row.title + "\n" + row.matched : row.title}
        >
          {row.title}
        </span>
      ),
    },
    {
      key: "companyName",
      label: "Company",
      sortable: true,
      render: (row) =>
        row.companyName ? (
          <CellLink href={href(row)} title={row.companyName}>
            {shortCompanyName(row.companyName)}
          </CellLink>
        ) : (
          "Ad hoc"
        ),
    },
    {
      key: "signatures",
      label: "Signatures",
      sortable: false,
      render: (row) => (
        <SignatureProgress signing={row.signatures} title={row.title} />
      ),
    },
    {
      key: "lastActivity",
      label: "Last activity",
      sortable: true,
      render: (row) =>
        row.lastActivity ? (
          <CellLink href={href(row)} title={row.lastActivity.title}>
            {row.lastActivity.date}
          </CellLink>
        ) : (
          <EmptyCell />
        ),
    },
    {
      key: "nextReminder",
      label: "Next reminder",
      sortable: false,
      render: (row) => row.nextReminder ?? <EmptyCell />,
    },
    {
      key: "expiresAt",
      label: "Expiry date",
      sortable: true,
      render: (row) => {
        if (!row.expiresAt) return <EmptyCell />;
        const text = row.expiresAt.text;
        if (!row.expiresAt.soon) return text;
        return (
          <CellLink href={href(row)} title={"Expires soon: " + text}>
            <span className="esg-soon">
              <Icon name="alert" size={14} />
              {text}
              <span className="sr-only"> due soon</span>
            </span>
          </CellLink>
        );
      },
    },
    {
      key: "stageAt",
      label: "Sent/Completed",
      sortable: true,
      render: (row) => row.stageAt ?? <EmptyCell />,
    },
    {
      key: "documents",
      label: "Documents",
      sortable: false,
      render: (row) => (
        <DocumentsButton
          envelopeId={row.id}
          documents={row.documents}
          title={row.title}
        />
      ),
    },
    {
      key: "action",
      label: "Action",
      sortable: false,
      render: (row) => <RowAction row={row} listHref={listHref} />,
    },
    {
      key: "open",
      label: "",
      sortable: false,
      render: (row) => <span className="sr-only">{`Open ${row.title}`}</span>,
    },
  ];
}
