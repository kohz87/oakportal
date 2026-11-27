export const SETUP_USAGE = [
  "Usage:",
  '  npx tsx scripts/setup/create-first-admin.ts --workspace "Firm Name" --slug firm-slug --email admin@example.com --name "Admin Name" [--generate-password] [--allow-existing]',
  "",
  "  --workspace         the workspace name shown in the portal",
  "  --slug              a short lower-case id for the workspace (2 to 40 letters, digits or hyphens)",
  "  --email             the first Admin's sign-in email",
  "  --name              the first Admin's display name",
  "  --generate-password print a random password once (otherwise type it, or pipe it on stdin)",
  "  --allow-existing    the database may already hold users or workspaces; only add what is missing",
  "",
  "Run from the app folder. DATABASE_URL is read from .env. A password is printed only with --generate-password.",
].join("\n");
