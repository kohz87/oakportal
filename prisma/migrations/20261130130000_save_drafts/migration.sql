-- CreateTable
CREATE TABLE "GenerationWizardDraft" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "state" JSONB NOT NULL,
    "step" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GenerationWizardDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplatePartialDraft" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "partialId" TEXT NOT NULL,
    "savedById" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "displayName" VARCHAR(200),
    "description" TEXT,
    "category" "TemplatePartialCategory" NOT NULL DEFAULT 'OTHER',
    "contentJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TemplatePartialDraft_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GenerationWizardDraft_workspaceId_idx" ON "GenerationWizardDraft"("workspaceId");

-- CreateIndex
CREATE INDEX "GenerationWizardDraft_workspaceId_userId_updatedAt_idx" ON "GenerationWizardDraft"("workspaceId", "userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "GenerationWizardDraft_workspaceId_id_key" ON "GenerationWizardDraft"("workspaceId", "id");

-- CreateIndex
CREATE INDEX "TemplatePartialDraft_workspaceId_idx" ON "TemplatePartialDraft"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "TemplatePartialDraft_workspaceId_id_key" ON "TemplatePartialDraft"("workspaceId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TemplatePartialDraft_workspaceId_partialId_key" ON "TemplatePartialDraft"("workspaceId", "partialId");

-- AddForeignKey
ALTER TABLE "GenerationWizardDraft" ADD CONSTRAINT "GenerationWizardDraft_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GenerationWizardDraft" ADD CONSTRAINT "GenerationWizardDraft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplatePartialDraft" ADD CONSTRAINT "TemplatePartialDraft_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplatePartialDraft" ADD CONSTRAINT "TemplatePartialDraft_workspaceId_partialId_fkey" FOREIGN KEY ("workspaceId", "partialId") REFERENCES "TemplatePartial"("workspaceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplatePartialDraft" ADD CONSTRAINT "TemplatePartialDraft_savedById_fkey" FOREIGN KEY ("savedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
