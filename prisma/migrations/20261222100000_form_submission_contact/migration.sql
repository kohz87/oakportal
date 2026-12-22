-- A form response can be linked to a contact as well as to a company (NF13). The column is nullable, so every existing response
-- keeps working unchanged; the stored answers are never copied into the contact.
ALTER TABLE "FormSubmission" ADD COLUMN "contactId" TEXT;

CREATE INDEX "FormSubmission_workspaceId_contactId_idx" ON "FormSubmission"("workspaceId", "contactId");

ALTER TABLE "FormSubmission" ADD CONSTRAINT "FormSubmission_workspaceId_contactId_fkey" FOREIGN KEY ("workspaceId", "contactId") REFERENCES "Contact"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
