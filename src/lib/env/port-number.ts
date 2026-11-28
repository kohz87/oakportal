import { z } from "zod";

// A port number from 1 to 65535, as the text an environment variable holds.
export const portNumber = (name: string) =>
  z.string().regex(/^[1-9][0-9]{0,4}$/, { error: `${name} must be a port number from 1 to 65535` }).refine((v) => Number(v) <= 65535, {
    error: `${name} must be a port number from 1 to 65535`,
  });
