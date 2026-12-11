"use client";

import { useEffect, useState } from "react";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import type { ConnectorType } from "@/generated/prisma/client";
import type { ConnectorDto } from "@/server/connectors/connector-dto";
import { CONNECTOR_TYPE_LABELS } from "@/server/connectors/provider-labels";
import { connectorFieldKeys } from "../_lib/connector-field-keys";
import { describeConnectorTest } from "../_lib/describe-connector-test";
import { saveConnectorAction } from "../actions/save-connector-action";
import { ConnectorDefaultButton } from "./ConnectorDefaultButton";
import { ConnectorEnabledButton } from "./ConnectorEnabledButton";
import { ConnectorFieldsByType } from "./ConnectorFieldsByType";
import { ConnectorTestButton } from "./ConnectorTestButton";
import { SyncCalendarButton } from "./SyncCalendarButton";

// The types a person can add from the drawer. Accounting and file storage are not set up here yet.
const ADDABLE_TYPES: readonly ConnectorType[] = ["AI", "SMTP", "SHAREPOINT", "MAS_RATES", "ACRA", "SCREENING"];

export interface ConnectorFormProps {
  connector: ConnectorDto | null;
  initialType: ConnectorType;
  onDone: () => void;
  onCancel: () => void;
  redirectUri?: string | null;
}

// The configure form. Saving keeps the drawer open on error and closes it on success.
export function ConnectorForm({ connector, initialType, onDone, onCancel, redirectUri }: ConnectorFormProps) {
  const { state, pending, blocked, formProps } = useKeptForm(saveConnectorAction, null, "Connector saved");
  const [type, setType] = useState<ConnectorType>(connector?.type ?? initialType);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form {...formProps} className="stack">
      {connector ? (
        <input type="hidden" name="connectorId" value={connector.id} />
      ) : (
        <Field label="Type">
          <SelectInput
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value as ConnectorType)}
            options={ADDABLE_TYPES.map((option) => ({ value: option, label: CONNECTOR_TYPE_LABELS[option] }))}
          />
        </Field>
      )}
      {connector ? <input type="hidden" name="type" value={type} /> : null}
      <Field label="Name">
        <TextInput name="name" defaultValue={connector?.name ?? ""} maxLength={80} placeholder="Blank uses the provider's name" />
      </Field>
      <ConnectorFieldsByType type={type} connector={connector} errors={state && !state.ok ? state.fieldErrors : {}} redirectUri={redirectUri} />
      <FormError state={state} shownKeys={connectorFieldKeys(type)} />
      <div className="acts end">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {pending ? "Saving" : "Save connector"}
        </Button>
      </div>
      {connector ? (
        <section className="stack">
          <h3>Status</h3>
          <div className="acts">
            <ConnectorEnabledButton connectorId={connector.id} enabled={connector.status === "ENABLED"} />
            <ConnectorDefaultButton connectorId={connector.id} isDefault={connector.isDefault} enabled={connector.status === "ENABLED"} />
          </div>
          <h3>Test connection</h3>
          <p className="foot-note">Tests use the saved settings, so save changes first.</p>
          <p className="foot-note">{describeConnectorTest(connector.type, connector.values).full}</p>
          <ConnectorTestButton
            connectorId={connector.id}
            disabled={connector.status !== "ENABLED"}
            offerSendToMe={connector.type === "SMTP" || (connector.type === "SHAREPOINT" && connector.values.sendMail === true)}
            sendToMeLabel={connector.type === "SMTP" ? undefined : "Send a test email to me"}
            lastStatus={connector.lastTestStatus}
            lastMessage={connector.lastTestMessage}
          />
          {connector.type === "SHAREPOINT" && connector.status === "ENABLED" && connector.values.calendarEnabled === true ? (
            <>
              <h3>Firm calendar</h3>
              <p className="foot-note">Uses the saved settings. Open deadlines and task due dates (next 180 days) go to the calendar of the shared mailbox.</p>
              <SyncCalendarButton connectorId={connector.id} />
            </>
          ) : null}
        </section>
      ) : null}
    </form>
  );
}
