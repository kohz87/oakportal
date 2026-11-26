import { SOURCE_SETUP } from "../../source-map/source-setup";
import type { TableSpec } from "../../engine/types";
import { CONNECTOR_RULES } from "../../rules/connector-rules";
import { shapeConnectorRows } from "../../rules/shape-connector-rows";
import { shapeLetterheadRows } from "../../rules/shape-letterhead-rows";

const IMAGE = { mimeDefault: "image/png", required: false } as const;

// Setup: connectors (secrets re-encrypted, R10), their models and usage, the letterhead and company SharePoint folders.
// Oakcloud's Connector and ConnectorUsageLog carry workspaceId, which the source map also names tenantId so only this
// tenant's rows are read. Shared (no workspace) and deleted connectors are not copied.
export const SETUP_SPECS: TableSpec[] = [
  {
    target: "Connector",
    source: "Connector",
    map: SOURCE_SETUP,
    scope: "tenant",
    rules: CONNECTOR_RULES,
    shapeRows: shapeConnectorRows,
    skip: (row) => (typeof row._skip === "string" ? row._skip : null),
  },
  { target: "ConnectorModelConfig", source: "ConnectorModelConfig", map: SOURCE_SETUP, scope: "all" },
  { target: "ConnectorUsageLog", source: "ConnectorUsageLog", map: SOURCE_SETUP, scope: "tenant" },
  {
    target: "WorkspaceLetterhead",
    source: "WorkspaceLetterhead",
    map: SOURCE_SETUP,
    scope: "tenant",
    keyFields: ["workspaceId"],
    shapeRows: shapeLetterheadRows,
    files: [
      { to: "headerImageFileId", key: "headerImageKey", name: "headerImageKeyName", ...IMAGE },
      { to: "footerImageFileId", key: "footerImageKey", name: "footerImageKeyName", ...IMAGE },
      { to: "logoFileId", key: "logoKey", name: "logoKeyName", ...IMAGE },
    ],
  },
  { target: "CompanySharePointFolder", source: "CompanySharePointFolder", map: SOURCE_SETUP, scope: "tenant" },
];
