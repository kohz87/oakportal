-- Data only. The "automations" resource reached roles only through the seed, so existing workspaces had no rows for it and the
-- page failed. Give the system roles what the seed gives them. The seed also gives the role named "Auditor" (not a system role)
-- READ: add it only when that role has no automations rows yet. No other role is changed. RolePermission.id has no default.
INSERT INTO "RolePermission" ("id", "roleId", "resource", "action")
SELECT gen_random_uuid()::text, r."id", 'automations', g."action"::"PermissionAction"
FROM "Role" r
JOIN (VALUES
  ('Admin', 'READ'), ('Admin', 'CREATE'), ('Admin', 'UPDATE'), ('Admin', 'DELETE'), ('Admin', 'APPROVE'),
  ('Manager', 'READ'), ('Manager', 'CREATE'), ('Manager', 'UPDATE'), ('Manager', 'DELETE'), ('Manager', 'APPROVE'),
  ('Staff', 'READ'),
  ('Auditor', 'READ')
) AS g("role", "action") ON g."role" = r."name"
WHERE (g."role" <> 'Auditor' AND r."isSystem" = true)
   OR (g."role" = 'Auditor' AND NOT EXISTS (SELECT 1 FROM "RolePermission" p WHERE p."roleId" = r."id" AND p."resource" = 'automations'))
ON CONFLICT ("roleId", "resource", "action") DO NOTHING;
