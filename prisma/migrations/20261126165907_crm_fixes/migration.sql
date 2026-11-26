-- AlterTable
ALTER TABLE "CompanyShareholder" ALTER COLUMN "numberOfShares" SET DATA TYPE BIGINT;

-- AlterTable
ALTER TABLE "ShareCapital" ALTER COLUMN "numberOfShares" SET DATA TYPE BIGINT;

-- CreateIndex
CREATE UNIQUE INDEX "Connector_workspaceId_id_key" ON "Connector"("workspaceId", "id");

-- AddForeignKey
ALTER TABLE "CompanySharePointFolder" ADD CONSTRAINT "CompanySharePointFolder_workspaceId_connectorId_fkey" FOREIGN KEY ("workspaceId", "connectorId") REFERENCES "Connector"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;