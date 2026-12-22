import { Card, DrawerHead, EmptyState, KeyValue, Pill } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { listClientServices } from "@/server/client-services/list-client-services";
import { applicabilityView } from "../_lib/applicability-view";
import { cadenceLabel } from "../../setup/catalog/_lib/cadence-label";
import { serviceStatusView } from "../_lib/service-status";
import type { ServiceCycleGroup } from "../_lib/group-service-cycles";
import type { SelectOption } from "@/components/ui";
import { EndServiceForm } from "./EndServiceForm";
import { SetupDeadlinesButton } from "./SetupDeadlinesButton";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { EditServiceDialog } from "./EditServiceDialog";
import { FoldPanel } from "../../_shared/FoldPanel";
import { ServiceCycles } from "./ServiceCycles";
import { ServiceNextDeadlines, type NextDeadline } from "./ServiceNextDeadlines";
import { ServiceParameterForm, type ParameterField } from "./ServiceParameterForm";

export type ServiceRow = Awaited<ReturnType<typeof listClientServices>>[number];
export type ParameterSet = { ruleId: string; ruleName: string; definitions: ParameterField[] };

export interface ServiceDetailProps {
  service: ServiceRow;
  companyName: string;
  cycles: ServiceCycleGroup[];
  nextDeadlines: NextDeadline[];
  parameterSets: ParameterSet[];
  /** An archived service: facts, rules and deadlines only, no editing or ending. */
  readOnly?: boolean;
  /** The client's owner and the choices for it; without choices Edit service has no Owner field. */
  ownerUserId?: string | null;
  ownerOptions?: readonly SelectOption[];
  /** Shows "Set up deadlines for this service" (the person may update services and create deadlines). */
  canSetUpDeadlines?: boolean;
}

// The service drawer body: facts, rules, parameters, cycles, the next deadlines, and ending the service (the End service card sits right under Edit service).
export function ServiceDetail({ service, companyName, cycles, nextDeadlines, parameterSets, readOnly = false, ownerUserId = null, ownerOptions, canSetUpDeadlines = false }: ServiceDetailProps) {
  const status = serviceStatusView(service.status);
  const withFields = readOnly ? [] : parameterSets.filter((set) => set.definitions.length > 0);
  return (
    <>
      <DrawerHead title={service.serviceName} />
      <div className="stack">
        <span className="crumb">{companyName}</span>
        <span>
          <Pill tone={status.tone}>{status.label}</Pill>
          {readOnly ? <> <Pill tone="grey">Archived</Pill></> : null}
        </span>
        {readOnly ? <span className="mut">This service was removed. It is shown read-only for the record.</span> : null}
      </div>
      {!readOnly && (service.status === "ACTIVE" || service.status === "PAUSED") ? (
        <div className="acts">
          <EditServiceDialog
            clientServiceId={service.id}
            serviceName={service.serviceName}
            status={service.status}
            startDay={storedDayKey(service.startDate)}
            ownerUserId={ownerUserId}
            ownerOptions={ownerOptions}
          />
          {canSetUpDeadlines && service.status === "ACTIVE" ? <SetupDeadlinesButton serviceId={service.id} /> : null}
        </div>
      ) : null}
      {!readOnly && service.status !== "ENDED" ? (
        <Card title="End this service" subtitle="Open deadlines after the end date are cancelled. The history is kept.">
          <FoldPanel label="End service">
            <EndServiceForm clientServiceId={service.id} />
          </FoldPanel>
        </Card>
      ) : null}
      <KeyValue
        pairs={[
          ["Family", service.familyName],
          ["Cadence", cadenceLabel(service.serviceCadence, service.customCadenceLabel ?? null)],
          ["Start", formatDate(service.startDate)],
          ["End", service.endDate ? formatDate(service.endDate) : "Open-ended"],
        ]}
      />
      <Card title="Deadline rules" subtitle="Which rules this service runs">
        {service.rules.length === 0 ? (
          <EmptyState title="This service has no deadline rules" />
        ) : (
          <div className="list">
            {service.rules.map((rule) => {
              const view = applicabilityView(rule.applicabilityState);
              return (
                <div key={rule.ruleId} className="stack pad-x">
                  <span>
                    <b>{rule.ruleName}</b> <Pill tone={view.tone}>{view.label}</Pill>
                  </span>
                  {rule.applicabilityReason ? <span className="mut">{rule.applicabilityReason}</span> : null}
                </div>
              );
            })}
          </div>
        )}
      </Card>
      {withFields.length > 0 ? (
        <Card title="Parameters" subtitle="Values the rules need. Blank fields keep what is saved.">
          {withFields.map((set) => (
            <div key={set.ruleId} className="stack">
              <b>{set.ruleName}</b>
              <ServiceParameterForm clientServiceId={service.id} ruleId={set.ruleId} definitions={set.definitions} />
            </div>
          ))}
        </Card>
      ) : null}
      <ServiceCycles cycles={cycles} />
      <ServiceNextDeadlines deadlines={nextDeadlines} />
    </>
  );
}
