import { DrawerHead, EmptyState } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { loadRuleParameters } from "@/server/catalog/load-rule-parameters";
import type { RuleParameterDetail } from "@/server/catalog/rule-parameter-detail";
import { listClientServices } from "@/server/client-services/list-client-services";
import { hasPermission } from "@/lib/permissions/has-permission";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { listCompanyLevelDeadlines } from "@/server/client-services/list-company-level-deadlines";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { groupServiceCycles } from "../_lib/group-service-cycles";
import { serviceOwnerOptions } from "../_lib/service-owner-options";
import { toFieldDefinitions } from "../_lib/to-field-definitions";
import { ServiceDetail, type ParameterSet } from "./ServiceDetail";

export interface ServiceDrawerBodyProps {
  serviceId: string;
  companyId: string;
  companyName: string;
  /** True when the service is in the Archived switch: it opens read-only. */
  archived?: boolean;
  /** The client's owner (a user id), for Edit service. */
  ownerUserId?: string | null;
}

// Loads one service with its deadlines and rule parameters for the drawer. An archived service opens read-only.
export async function ServiceDrawerBody({ serviceId, companyId, companyName, archived = false, ownerUserId = null }: ServiceDrawerBodyProps) {
  const ctx = await requireCtx();
  try {
    const services = await listClientServices(ctx, { companyId, archived });
    const service = services.find((row) => row.id === serviceId);
    if (!service) {
      return (
        <>
          <DrawerHead title="Service" />
          <EmptyState title="Service not found" description="It may have been removed." />
        </>
      );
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
    // Setting up deadlines and changing the owner both write: only offered to someone who may (the owner is the client's, so it needs companies:update too).
    const [canUpdate, canCreateDeadlines, canUpdateClient] = archived ? [false, false, false] : await Promise.all([hasPermission(ctx, "services", "update"), hasPermission(ctx, "deadlines", "create"), hasPermission(ctx, "companies", "update")]);
    const ownerOptions = canUpdate && canUpdateClient ? serviceOwnerOptions(await listWorkspaceMembers(ctx), ctx.userId) : undefined;
    const own = deadlines.rows.filter((row) => row.status === "OPEN").slice(0, 5);
    // Nothing linked to this service yet: show the client's own unlinked deadlines for the rules it runs (the same match as the table), marked as not linked.
    const nextDeadlines = own.length > 0 || archived ? own : await listCompanyLevelDeadlines(ctx, { serviceId, limit: 5 });
    return (
      <ServiceDetail
        service={service}
        companyName={companyName}
        cycles={groupServiceCycles(deadlines.rows)}
        nextDeadlines={nextDeadlines}
        parameterSets={parameterSets}
        readOnly={archived}
        ownerUserId={ownerUserId}
        ownerOptions={ownerOptions}
        canSetUpDeadlines={canUpdate && canCreateDeadlines}
      />
    );
  } catch (err) {
    if (err instanceof AppError) {
      return (
        <>
          <DrawerHead title="Service" />
          <EmptyState title="This service cannot load" description={err.message} />
        </>
      );
    }
    throw err;
  }
}
