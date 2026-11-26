-- DropForeignKey
ALTER TABLE "BillingCoverageIssue" DROP CONSTRAINT "BillingCoverageIssue_workspaceId_clientServiceId_fkey";

-- DropForeignKey
ALTER TABLE "BillingOccurrence" DROP CONSTRAINT "BillingOccurrence_workspaceId_clientServiceId_fkey";

-- DropIndex
DROP INDEX "ChartOfAccount_workspaceId_companyId_code_key";

-- CreateIndex
CREATE UNIQUE INDEX "ClientService_workspaceId_id_companyId_key" ON "ClientService"("workspaceId", "id", "companyId");

-- AddForeignKey
ALTER TABLE "BillingOccurrence" ADD CONSTRAINT "BillingOccurrence_workspaceId_clientServiceId_companyId_fkey" FOREIGN KEY ("workspaceId", "clientServiceId", "companyId") REFERENCES "ClientService"("workspaceId", "id", "companyId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingCoverageIssue" ADD CONSTRAINT "BillingCoverageIssue_workspaceId_clientServiceId_companyId_fkey" FOREIGN KEY ("workspaceId", "clientServiceId", "companyId") REFERENCES "ClientService"("workspaceId", "id", "companyId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ChartOfAccount code is unique per company, or per workspace when there is no company.
CREATE UNIQUE INDEX "ChartOfAccount_company_code_key" ON "ChartOfAccount"("workspaceId", "companyId", "code") WHERE "companyId" IS NOT NULL;
CREATE UNIQUE INDEX "ChartOfAccount_workspace_code_key" ON "ChartOfAccount"("workspaceId", "code") WHERE "companyId" IS NULL;
