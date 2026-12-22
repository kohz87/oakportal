-- The response list and its search look up the intake item of each response by where it came from. Index only: no row or column changes.
CREATE INDEX "Proposal_workspaceId_sourceKind_sourceRef_idx" ON "Proposal"("workspaceId", "sourceKind", "sourceRef");
