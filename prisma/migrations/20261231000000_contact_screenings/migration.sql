-- Screening results of contacts. A new table and two new types only: no existing table or row changes.
CREATE TYPE "ContactScreeningOutcome" AS ENUM ('CLEAR', 'POSSIBLE_MATCH');
CREATE TYPE "ContactScreeningDecision" AS ENUM ('RULED_OUT', 'CONFIRMED');

CREATE TABLE "ContactScreening" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "contactId" TEXT NOT NULL,
    "outcome" "ContactScreeningOutcome" NOT NULL,
    "checkedOn" DATE NOT NULL,
    "note" VARCHAR(1000),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decision" "ContactScreeningDecision",
    "decisionNote" VARCHAR(1000),
    "decidedAt" TIMESTAMP(3),
    "decidedById" TEXT,

    CONSTRAINT "ContactScreening_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ContactScreening_workspaceId_idx" ON "ContactScreening"("workspaceId");
CREATE INDEX "ContactScreening_workspaceId_contactId_checkedOn_idx" ON "ContactScreening"("workspaceId", "contactId", "checkedOn");

ALTER TABLE "ContactScreening" ADD CONSTRAINT "ContactScreening_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ContactScreening" ADD CONSTRAINT "ContactScreening_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
