// Reads a required environment variable or throws a message that names it.
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`${name} is not set. Add it to the app .env file or pass it on the command line.`);
  }
  return value;
}
