-- Membership.status (suspend per workspace), firm details on Workspace, and a system-discard flag on generated documents.
CREATE TYPE "MembershipStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

ALTER TABLE "Membership" ADD COLUMN "status" "MembershipStatus" NOT NULL DEFAULT 'ACTIVE';

-- Accounts disabled before this change were suspended everywhere; keep their memberships suspended.
UPDATE "Membership" SET "status" = 'SUSPENDED' WHERE "userId" IN (SELECT "id" FROM "User" WHERE "status" = 'DISABLED');

ALTER TABLE "Workspace" ADD COLUMN "firmAddress" TEXT, ADD COLUMN "firmUen" TEXT;

ALTER TABLE "GeneratedDocument" ADD COLUMN "discardedBySystem" BOOLEAN NOT NULL DEFAULT false;
