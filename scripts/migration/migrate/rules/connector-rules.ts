import type { FieldRule } from "../engine/types";

// Field rules for Connector rows after shapeConnectorRows has added the _type, _provider and _configEncrypted fields.
export const CONNECTOR_RULES: FieldRule[] = [
  { to: "type", transform: (_v, row) => row._type },
  { to: "provider", transform: (_v, row) => row._provider },
  { to: "configEncrypted", transform: (_v, row) => row._configEncrypted },
  { to: "status", transform: (_v, row) => (row.isEnabled === false ? "DISABLED" : "ENABLED") },
  { to: "calls", transform: (_v, row) => Number(row.callCount ?? 0) },
  {
    to: "lastTestStatus",
    transform: (_v, row) => (typeof row.lastTestResult === "string" && row.lastTestResult !== "" ? (/^(ok|success|succeeded|passed)/i.test(row.lastTestResult) ? "PASSED" : "FAILED") : null),
  },
  {
    to: "lastTestMessage",
    transform: (_v, row) => (typeof row.lastTestResult === "string" && !/^(ok|success|succeeded|passed)/i.test(row.lastTestResult) && row.lastTestResult !== "" ? row.lastTestResult.slice(0, 200) : null),
  },
];
