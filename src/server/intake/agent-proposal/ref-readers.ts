import type { Ctx } from "@/lib/ctx/types";
import type { getScopedDb } from "@/lib/db/scoped";
import type { PermissionResource } from "@/lib/permissions/resources";
import { formatDate } from "@/lib/time/format-date";
import { openDeadlineHref } from "@/lib/links/open-deadline-href";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import type { RefKind } from "./ref-kind";

type Scoped = ReturnType<typeof getScopedDb>;

export interface RefReader {
  // The read permission the name needs. Null: colleagues' names show to everyone in the workspace, as owners do on every page.
  resource: PermissionResource | null;
  // The live records with these ids, in this workspace.
  read(ctx: Ctx, db: Scoped, ids: string[]): Promise<{ id: string; name: string }[]>;
  href: ((id: string) => string) | null;
}

const path = (base: string) => (id: string) => base + encodeURIComponent(id);

// How the name behind each kind of id is read (one query for all the ids of a kind; a pipeline version takes a second for the
// pipelines' names) and where it links to.
export const REF_READERS: Record<RefKind, RefReader> = {
  company: {
    resource: "companies",
    read: (_ctx, db, ids) => db.company.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, name: true } }),
    href: path("/companies/"),
  },
  contact: {
    resource: "contacts",
    read: async (_ctx, db, ids) =>
      (await db.contact.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, fullName: true, corporateName: true } })).map((row) => ({
        id: row.id,
        name: row.fullName || row.corporateName || "Contact",
      })),
    href: path("/contacts/"),
  },
  member: {
    resource: null,
    read: async (ctx, _db, ids) => [...(await loadUserNames(ctx, ids))].map(([id, name]) => ({ id, name })),
    href: null,
  },
  task: {
    resource: "tasks",
    read: async (_ctx, db, ids) => (await db.task.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, title: true } })).map((row) => ({ id: row.id, name: row.title })),
    href: path("/tasks/"),
  },
  deadline: {
    resource: "deadlines",
    read: async (_ctx, db, ids) =>
      (await db.deadlineOccurrence.findMany({ where: { id: { in: ids } }, select: { id: true, milestoneKey: true, operativeDueDate: true } })).map((row) => ({
        id: row.id,
        name: row.milestoneKey + ", due " + formatDate(row.operativeDueDate),
      })),
    href: openDeadlineHref,
  },
  envelope: {
    resource: "esigning",
    read: async (_ctx, db, ids) => (await db.esigningEnvelope.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, title: true } })).map((row) => ({ id: row.id, name: row.title })),
    href: path("/documents/esigning/"),
  },
  document: {
    resource: "vault",
    read: async (_ctx, db, ids) => (await db.document.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, fileName: true } })).map((row) => ({ id: row.id, name: row.fileName })),
    href: path("/documents/vault/"),
  },
  template: {
    resource: "templates",
    read: (_ctx, db, ids) => db.documentTemplate.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, name: true } }),
    href: path("/setup/templates/"),
  },
  partial: {
    resource: "partials",
    read: async (_ctx, db, ids) => (await db.templatePartial.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, name: true, displayName: true } })).map((row) => ({ id: row.id, name: row.displayName ?? row.name })),
    href: path("/setup/sections/"),
  },
  variant: {
    resource: "catalog",
    read: (_ctx, db, ids) => db.serviceVariant.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, name: true } }),
    href: null,
  },
  pipelineVersion: {
    resource: "pipelines",
    read: async (_ctx, db, ids) => {
      const versions = await db.taskPipelineVersion.findMany({ where: { id: { in: ids } }, select: { id: true, version: true, pipelineId: true } });
      const pipelines = await db.taskPipeline.findMany({ where: { id: { in: versions.map((row) => row.pipelineId) }, deletedAt: null }, select: { id: true, name: true } });
      const names = new Map(pipelines.map((row) => [row.id, row.name]));
      return versions.flatMap((row) => (names.has(row.pipelineId) ? [{ id: row.id, name: names.get(row.pipelineId) + ", version " + row.version }] : []));
    },
    href: null,
  },
};
