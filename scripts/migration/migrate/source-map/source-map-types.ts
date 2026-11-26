// One Oakcloud table: its database name and the database column behind each scalar Prisma field.
export interface SourceTable {
  table: string;
  cols: Record<string, string>;
}

export type SourceMap = Record<string, SourceTable>;
