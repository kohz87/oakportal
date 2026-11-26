// Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column).
// Regenerate when the Oakcloud schema changes; the migrator never reads that schema at run time.
export const SOURCE_IDENTITY = {
  User: { table: "users", cols: {"id":"id","email":"email","passwordHash":"passwordHash","firstName":"firstName","lastName":"lastName","isActive":"isActive","lastLoginAt":"lastLoginAt","createdAt":"createdAt","updatedAt":"updatedAt","deletedAt":"deletedAt","mustChangePassword":"mustChangePassword","passwordResetToken":"passwordResetToken","passwordResetExpires":"passwordResetExpires","passwordChangedAt":"passwordChangedAt","tenantId":"tenantId"} },
  UserRoleAssignment: { table: "user_role_assignments", cols: {"id":"id","userId":"userId","roleId":"roleId","companyId":"companyId","createdAt":"createdAt"} },
  Role: { table: "roles", cols: {"id":"id","tenantId":"tenantId","name":"name","description":"description","isSystem":"isSystem","systemRoleType":"systemRoleType","createdAt":"createdAt","updatedAt":"updatedAt"} },
  Workspace: { table: "tenants", cols: {"id":"id","name":"name","slug":"slug","status":"status","contactEmail":"contactEmail","contactPhone":"contactPhone","settings":"settings","maxUsers":"maxUsers","maxCompanies":"maxCompanies","maxStorageMb":"maxStorageMb","logoUrl":"logoUrl","primaryColor":"primaryColor","createdAt":"createdAt","updatedAt":"updatedAt","deletedAt":"deletedAt","deletedReason":"deletedReason","activatedAt":"activatedAt","suspendedAt":"suspendedAt","suspendReason":"suspendReason"} },
} as const;
