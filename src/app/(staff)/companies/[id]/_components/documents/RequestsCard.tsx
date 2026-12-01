import { Card } from "@/components/ui";
import type { RequestSummary } from "@/server/requests/request-summary";
import { RequestBlock } from "./RequestBlock";

export interface RequestsCardProps {
  companyId: string;
  requests: RequestSummary[];
}

// The company's document requests, newest first. New requests start from the Request documents button on the Documents card (one entry point).
export function RequestsCard({ companyId, requests }: RequestsCardProps) {
  const open = requests.filter((request) => request.status !== "REQUEST_CANCELLED" && request.status !== "REQUEST_RESOLVED").length;
  return (
    <Card
      title="Requests to the client"
      subtitle={requests.length ? open + " open" : "None yet"}
    >
      {requests.length === 0 ? (
        <p className="foot-note">Use the Request documents button to ask for them. Uploads land in this vault automatically.</p>
      ) : (
        requests.map((request) => <RequestBlock key={request.id} companyId={companyId} request={request} />)
      )}
    </Card>
  );
}
