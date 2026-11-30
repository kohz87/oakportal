import { z } from "zod";

const id = z.string().trim().min(1).max(64);

// The input the prepare_envelope tool and the service take. Signers are named by contact id only: their addresses are read from the
// contact records on the server, so no email or address can be typed in.
export const prepareAgentEnvelopeSchema = z.object({
  companyId: id,
  documents: z
    .array(z.object({ kind: z.enum(["generated", "vault"]), id }))
    .min(1, "Choose at least one document.")
    .max(10),
  signerContactIds: z.array(id).min(1, "Choose at least one signer.").max(10),
  title: z.string().trim().min(1, "Give the envelope a title.").max(200).optional(),
  message: z.string().trim().max(2000).optional(),
});
