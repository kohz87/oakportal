import { Card, EmptyState, KeyValue, Pill } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { listClientServices } from "@/server/client-services/list-client-services";
import { applicabilityView } from "../_lib/applicability-view";
import { cadenceLabel } from "../_lib/cadence-label";
import { serviceStatusView } from "../_lib/service-status";
import type { ServiceCycleGroup } from "../_lib/group-service-cycles";
import { EndServiceForm } from "./EndServiceForm";
import { FormActionButton } from "../../_shared/FormActionButton";
import { pauseServiceAction } from "../actions/pause-service-action";
import { resumeServiceAction } from "../actions/resume-service-action";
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
}

// The service drawer body: facts, rules, parameters, cycles, the next deadlines, and ending the service.
export function ServiceDetail({ service, companyName, cycles, nextDeadlines, parameterSets, readOnly = false }: ServiceDetailProps) {
  const status = serviceStatusView(service.status);
  const withFields = readOnly ? [] : parameterSets.filter((set) => set.definitions.length > 0);
  return (
    <>
      <div className="stack">
        <span className="crumb">{companyName}</span>
        <h2>{service.serviceName}</h2>
        <span>
          <Pill tone={status.tone}>{status.label}</Pill>
          {readOnly ? <> <Pill tone="grey">Archived</Pill></> : null}
        </span>
        {readOnly ? <span className="mut">This service was removed. It is shown read-only for the record.</span> : null}
      </div>
      {!readOnly && (service.status === "ACTIVE" || service.status === "PAUSED") ? (
        <div className="acts">
          {service.status === "ACTIVE" ? (
            <FormActionButton label="Pause service" action={pauseServiceAction} fields={{ clientServiceId: service.id }} />
          ) : (
            <FormActionButton label="Resume service" action={resumeServiceAction} fields={{ clientServiceId: service.id }} variant="primary" />
          )}
          <span className="foot-note">Pausing stops new deadlines and billing; ending keeps the history.</span>
        </div>
      ) : null}
      <KeyValue
        pairs={[
          ["Family", service.familyName],
          ["Cadence", cadenceLabel(service.serviceCadence)],
          ["Start", formatDate(service.startDate)],
          ["End", service.endDate ? formatDate(service.endDate) : "Open-ended"],
        ]}
      />
      <Card title="Deadline rules" subtitle="Which rules this service runs">
        {service.rules.length === 0 ? (
          <EmptyState title="No rules" description="This service has no deadline rules." />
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
      {!readOnly && service.status !== "ENDED" ? (
        <Card title="End service" subtitle="Open deadlines after the end date are cancelled">
          <FoldPanel label="End service">
            <EndServiceForm clientServiceId={service.id} />
          </FoldPanel>
        </Card>
      ) : null}
    </>
  );
}
