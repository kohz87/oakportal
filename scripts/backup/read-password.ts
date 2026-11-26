import { readPasswordFromStdin } from "./read-password-from-stdin";
import { readPasswordFromTty } from "./read-password-from-tty";

// A terminal gets a no-echo prompt; anything piped in is read as the first line.
export function readPassword(prompt: string): Promise<string> {
  return process.stdin.isTTY ? readPasswordFromTty(prompt) : readPasswordFromStdin();
}
