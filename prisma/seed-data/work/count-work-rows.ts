import type { PrismaClient } from "../../../src/generated/prisma/client";

// Row counts of the work sample data in one workspace, as printable lines. Overdue means open and due before today (Singapore).
export async function countWorkRows(db: PrismaClient, workspaceId: string): Promise<string[]> {
  const today = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Singapore" }) + "T00:00:00.000Z");
  const where = { workspaceId };
  const [services, paused, ended, deadlines, open, overdue, closed, waived, tasks, linked, pipelines] = await Promise.all([
    db.clientService.count({ where }),
    db.clientService.count({ where: { ...where, status: "PAUSED" } }),
    db.clientService.count({ where: { ...where, status: "ENDED" } }),
    db.deadlineOccurrence.count({ where }),
    db.deadlineOccurrence.count({ where: { ...where, status: "OPEN" } }),
    db.deadlineOccurrence.count({ where: { ...where, status: "OPEN", operativeDueDate: { lt: today } } }),
    db.deadlineOccurrence.count({ where: { ...where, status: "COMPLETED" } }),
    db.deadlineOccurrence.count({ where: { ...where, status: "WAIVED" } }),
    db.task.count({ where }),
    db.task.count({ where: { ...where, deadlineOccurrenceId: { not: null } } }),
    db.taskPipeline.count({ where }),
  ]);
  return [
    "ClientService " + services + " (" + paused + " paused, " + ended + " ended)",
    "Deadlines " + deadlines + ": " + open + " open (" + overdue + " overdue), " + closed + " closed, " + waived + " waived",
    "TaskPipeline " + pipelines,
    "Task " + tasks + " (" + linked + " linked to a deadline)",
  ];
}
