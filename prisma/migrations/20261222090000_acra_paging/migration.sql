-- Paging the ACRA register by name, and the number of companies the last sync changed.
CREATE INDEX "AcraEntity_workspaceId_entityName_uen_idx" ON "AcraEntity"("workspaceId", "entityName", "uen");

ALTER TABLE "AcraSyncState" ADD COLUMN "companiesUpdated" INTEGER;
