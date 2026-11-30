import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { NotFoundError } from "@/lib/errors";

export interface AgentOccurrenceView {
  id: string;
  companyId: string;
  status: string;
  expectedDay: string;
  quantity: string | null;
  // Shown to the approver so they can tell which row a proposal is about.
  label: string;
}

// The row an agent proposes a change to: its status and expected day (checked again when the approver applies it) and a
// readable label. The day and status are read here too, so the proposal can record what the agent saw.
export async function describeOccurrenceForAgent(ctx: Ctx, occurrenceId: string): Promise<AgentOccurrenceView> {
  const scoped = getScopedDb(ctx);
  const row = await scoped.billingOccurrence.findFirst({
    where: { id: occurrenceId },
    select: { id: true, companyId: true, clientServiceId: true, status: true, operativeExpectedDate: true, quantity: true },
  });
  if (!row) throw new NotFoundError("Billing occurrence not found.");
  const [company, service] = await Promise.all([
    scoped.company.findFirst({ where: { id: row.companyId }, select: { name: true } }),
    scoped.clientService.findFirst({ where: { id: row.clientServiceId }, select: { serviceName: true } }),
  ]);
  const expectedDay = storedDayKey(row.operativeExpectedDate);
  return {
    id: row.id,
    companyId: row.companyId,
    status: row.status,
    expectedDay,
    quantity: row.quantity == null ? null : row.quantity.toString(),
    label: (company?.name ?? "Company") + ", " + (service?.serviceName ?? "service") + ", expected " + expectedDay,
  };
}
