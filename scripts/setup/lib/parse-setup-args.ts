import { z } from "zod";
import { normalizeEmail } from "../../../src/server/auth/normalize-email";
import type { ParsedSetupArgs } from "./first-admin-types";
import { SETUP_USAGE } from "./setup-usage";

const VALUE_FLAGS: readonly string[] = ["--workspace", "--slug", "--email", "--name"];
const SWITCH_FLAGS: readonly string[] = ["--generate-password", "--allow-existing", "--with-starter-set"];

const requestSchema = z.object({
  workspaceName: z.string().trim().min(1, "Give the workspace a name.").max(120),
  workspaceSlug: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{1,39}$/, "Use 2 to 40 lower-case letters, digits or hyphens, starting with a letter or digit."),
  email: z.email({ error: "Give a valid email address." }).max(254).transform((value) => normalizeEmail(value)),
  name: z.string().trim().min(1, "Give the admin a name.").max(120),
  allowExisting: z.boolean(),
});

// Reads the command line. Refuses unknown or repeated arguments and any value the schema rejects, before the database is touched.
export function parseSetupArgs(argv: readonly string[]): ParsedSetupArgs {
  const values = new Map<string, string>();
  const switches = new Set<string>();
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i] ?? "";
    if (SWITCH_FLAGS.includes(token)) {
      if (switches.has(token)) throw new Error("Repeated argument " + token + ".\n\n" + SETUP_USAGE);
      switches.add(token);
      continue;
    }
    if (!VALUE_FLAGS.includes(token)) throw new Error('Unknown argument "' + token + '".\n\n' + SETUP_USAGE);
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(token + " needs a value.\n\n" + SETUP_USAGE);
    if (values.has(token)) throw new Error("Repeated argument " + token + ".\n\n" + SETUP_USAGE);
    values.set(token, value);
    i++;
  }
  const missing = VALUE_FLAGS.filter((flag) => !values.has(flag));
  if (missing.length > 0) throw new Error("Missing " + missing.join(", ") + ".\n\n" + SETUP_USAGE);
  const parsed = requestSchema.safeParse({
    workspaceName: values.get("--workspace"),
    workspaceSlug: values.get("--slug"),
    email: values.get("--email"),
    name: values.get("--name"),
    allowExisting: switches.has("--allow-existing"),
  });
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => "- " + issue.path.join(".") + ": " + issue.message);
    throw new Error("Invalid arguments:\n" + problems.join("\n") + "\n\n" + SETUP_USAGE);
  }
  return { generatePassword: switches.has("--generate-password"), withStarterSet: switches.has("--with-starter-set"), request: parsed.data };
}
