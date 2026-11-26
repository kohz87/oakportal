import { EmptyState } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { loadRuleParameters } from "@/server/catalog/load-rule-parameters";
import type { RuleParameterDetail } from "@/server/catalog/rule-parameter-detail";
import { listClientServices } from "@/server/client-services/list-client-services";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { groupServiceCycles } from "../_lib/group-service-cycles";
import { toFieldDefinitions } from "../_lib/to-field-definitions";
import { ServiceDetail, type ParameterSet } from "./ServiceDetail";

export interface ServiceDrawerBodyProps {
  serviceId: string;
  companyId: string;
  companyName: string;
  /** True when the service is in the Archived switch: it opens read-only. */
  archived?: boolean;
}

// Loads one service with its deadlines and rule parameters for the drawer. An archived service opens read-only.
export async function ServiceDrawerBody({ serviceId, companyId, companyName, archived = false }: ServiceDrawerBodyProps) {
  const ctx = await requireCtx();
  try {
    const services = await listClientServices(ctx, { companyId, archived });
    const service = services.find((row) => row.id === serviceId);
    if (!service) {
      return <EmptyState title="Service not found" description="It may have been removed." icon="alert" />;
    }
    const [deadlines, parameterSets] = await Promise.all([
      listDeadlines(ctx, { serviceId, limit: 200 }),
      Promise.all(
        service.rules.map(async (rule): Promise<ParameterSet> => {
          const definitions: RuleParameterDetail[] = await loadRuleParameters(ctx, rule.ruleId).catch((): RuleParameterDetail[] => []);
          const fields = toFieldDefinitions(definitions);
          return {
            ruleId: rule.ruleId,
            ruleName: rule.ruleName,
            definitions: fields.map((field, index) => {
              const saved = rule.parameterValues[field.key];
              const current = saved === undefined || saved === null ? "" : saved === true ? "Yes" : saved === false ? "No" : String(saved);
              return { ...field, label: definitions[index]?.label ?? field.key, required: definitions[index]?.required ?? false, current };
            }),
          };
        }),
      ),
    ]);
    const nextDeadlines = deadlines.rows.filter((row) => row.status === "OPEN").slice(0, 5);
    return (
      <ServiceDetail
        service={service}
        companyName={companyName}
        cycles={groupServiceCycles(deadlines.rows)}
        nextDeadlines={nextDeadlines}
        parameterSets={parameterSets}
        readOnly={archived}
      />
    );
  } catch (err) {
    if (err instanceof AppError) return <EmptyState title="This service cannot load" description={err.message} icon="alert" />;
    throw err;
  }
}
