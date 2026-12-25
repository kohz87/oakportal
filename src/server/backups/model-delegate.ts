// The Prisma delegate for a model, looked up by name on a scoped client. Only the two read calls a backup needs.
export interface ModelDelegate {
  findMany(args: { where?: Record<string, unknown>; orderBy?: { id: "asc" }; take?: number }): Promise<Record<string, unknown>[]>;
  count(args: { where?: Record<string, unknown> }): Promise<number>;
}

export function modelDelegate(scoped: unknown, model: string): ModelDelegate {
  const key = model.charAt(0).toLowerCase() + model.slice(1);
  const delegate = (scoped as Record<string, ModelDelegate | undefined>)[key];
  if (!delegate) throw new Error("No delegate for model " + model);
  return delegate;
}
