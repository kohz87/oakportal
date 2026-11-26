import { z } from "zod";

const HTTP_URL = /^https?:\/\/\S+$/i;

export const setToolEnabledSchema = z.object({
  toolName: z.string().trim().min(1, "Choose a tool.").max(80),
  enabled: z.boolean(),
});

export const createAgentTokenSchema = z.object({
  name: z.string().trim().min(1, "Give the agent a name.").max(80, "Keep the name to 80 characters."),
  scopes: z.array(z.string().trim().min(1).max(80)).min(1, "Choose at least one tool."),
  expiresInDays: z.union([z.literal(30), z.literal(90), z.literal(365), z.null()]),
});

export const revokeAgentTokenSchema = z.object({
  tokenId: z.string().trim().min(1, "Choose a token.").max(64),
});

export const connectScoreSchema = z.object({
  baseUrl: z
    .string()
    .trim()
    .max(300)
    .refine((text) => HTTP_URL.test(text), "Enter the Score address, for example https://score.example.com."),
});
