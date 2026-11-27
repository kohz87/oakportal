import { Card } from "@/components/ui";
import type { RequestContact } from "@/server/requests/list-request-contacts";
import { RequestDocumentsButton } from "./RequestDocumentsButton";
import type { RequestSummary } from "@/server/requests/request-summary";
import { RequestBlock } from "./RequestBlock";

export interface RequestsCardProps {
  companyId: string;
  requests: RequestSummary[];
  contacts: RequestContact[];
}

// The company's document requests, newest first.
export function RequestsCard({ companyId, requests, contacts }: RequestsCardProps) {
  const open = requests.filter((request) => request.status !== "REQUEST_CANCELLED" && request.status !== "REQUEST_RESOLVED").length;
  return (
    <Card
      title="Requests to the client"
      subtitle={requests.length ? open + " open" : "None yet"}
      actions={<RequestDocumentsButton companyId={companyId} contacts={contacts} label="New request" icon="plus" />}
    >
      {requests.length === 0 ? (
        <p className="foot-note">Ask the client for documents. Uploads land in this vault automatically.</p>
      ) : (
        requests.map((request) => <RequestBlock key={request.id} companyId={companyId} request={request} />)
      )}
    </Card>
  );
}
