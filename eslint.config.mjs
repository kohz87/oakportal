import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // Raw db client is only for identity, audit, jobs and db code (docs/CONTRACTS.md section 2).
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-console": "error",
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["@/lib/db/client", "**/db/client", "./client"],
          message: "Use getScopedDb(ctx). The raw db client is only for src/lib/{auth,permissions,workspace,audit,db,backup}, the raw-client job files named in CONTRACTS section 2 and src/server/{auth,admin-identity,migration-import}.",
        }],
      }],
    },
  },
  {
    files: [
      "src/lib/auth/**", "src/lib/permissions/**", "src/lib/workspace/**", "src/server/auth/**",
      "src/lib/audit/**", "src/lib/db/**", "prisma/**", "tests/**",
      // Jobs: only the files that read global tables (docs/CONTRACTS.md section 2); job bodies use getScopedDb(ctx).
      "src/lib/jobs/jobs/cleanup-auth.ts", "src/lib/jobs/jobs/workspace-backups.ts",
      "src/lib/jobs/run-job.ts", "src/lib/jobs/sweep-stale-runs.ts", "src/lib/jobs/is-advisory-lock-held.ts", "src/lib/jobs/with-advisory-lock.ts", "src/lib/jobs/list-job-status.ts",
      // Identity admin (users, roles, invites: global tables) and global system backups (no workspaceId).
      "src/server/admin-identity/**", "src/lib/backup/**",
      // The Oakcloud import: one install-wide record (OakcloudImport, no workspaceId), see docs/CONTRACTS.md section 2.
      "src/server/migration-import/**",
      // The one raw lookup of a request by token hash (public client links carry no workspace).
      "src/server/requests/public/resolve-request-by-token.ts",
      // The two raw lookups of the public e-signing surface: a recipient by token hash, an envelope by certificate id.
      "src/server/esigning/public/resolve-signing-token.ts",
      "src/server/esigning/public/resolve-certificate-by-id.ts",
      // The three raw lookups of the public forms surface: a form by public id, a draft by token hash, a contact link by token hash.
      "src/server/forms/public/resolve-form-by-public-id.ts",
      "src/server/forms/public/resolve-draft-token.ts",
      "src/server/forms/public/resolve-contact-link-token.ts",
      // The one raw lookup of an agent token by hash (the MCP endpoint carries no session, so no workspace yet).
      "src/server/mcp/auth/resolve-agent-token.ts",
    ],
    rules: { "no-restricted-imports": "off" },
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
    ],
  },
];

export default eslintConfig;
