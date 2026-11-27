-- AlterTable
ALTER TABLE "OakcloudImport" ADD COLUMN "createdWorkspaceIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
