import type { MigrationContext } from "../context/types";

// The raw Prisma delegate for a model, typed by the few calls the importer makes.
export interface Delegate {
  findFirst(args: Record<string, unknown>): Promise<Record<string, unknown> | null>;
  create(args: Record<string, unknown>): Promise<Record<string, unknown>>;
  update(args: Record<string, unknown>): Promise<Record<string, unknown>>;
}

export function delegateFor(ctx: MigrationContext, model: string): Delegate {
  const key = model.charAt(0).toLowerCase() + model.slice(1);
  const delegate = (ctx.target as unknown as Record<string, Delegate | undefined>)[key];
  if (!delegate) throw new Error(`Oakportal schema has no model ${model}`);
  return delegate;
}
