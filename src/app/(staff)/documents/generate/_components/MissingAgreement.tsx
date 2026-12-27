import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { missingAgreementText } from "../_lib/missing-agreement-text";
import { AskWhoMayStart } from "./AskWhoMayStart";

export interface MissingAgreementProps {
  document: string;
  company: string;
  /** Leaves the batch, which is kept, for a new agreement; null for somebody who may not start one. */
  onStart: (() => void) | null;
  /** Reads the company again: one may have been started elsewhere. */
  onLook: () => void;
}

// In the place of a document whose company has no service agreement yet: what is missing, once, and the way to start one.
export function MissingAgreement({ document, company, onStart, onLook }: MissingAgreementProps) {
  return (
    <Card title={document} className="doc-panel">
      <p>{missingAgreementText([shortCompanyName(company)], [document])}</p>
      {onStart ? null : <AskWhoMayStart />}
      <div className="acts">
        {onStart ? (
          <Button variant="primary" onClick={onStart}>
            Start an agreement
          </Button>
        ) : null}
        <Button onClick={onLook}>Look again</Button>
      </div>
    </Card>
  );
}
