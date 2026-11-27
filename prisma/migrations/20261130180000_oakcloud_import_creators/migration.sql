-- AlterTable
ALTER TABLE "OakcloudImport" ADD COLUMN "createdWorkspaces" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN "runNotes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Keep what the earlier column knew: each workspace with the importer recorded on the row.
UPDATE "OakcloudImport"
SET "createdWorkspaces" = COALESCE((
  SELECT jsonb_agg(jsonb_build_object('workspaceId', w, 'createdById', "importedById"))
  FROM unnest("createdWorkspaceIds") AS w
), '[]'::jsonb)
WHERE "importedById" IS NOT NULL AND cardinality("createdWorkspaceIds") > 0;

-- AlterTable
ALTER TABLE "OakcloudImport" DROP COLUMN "createdWorkspaceIds";
