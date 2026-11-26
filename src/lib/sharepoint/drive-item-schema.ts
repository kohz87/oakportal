import { z } from "zod";

// The parts of a driveItem this app reads.
export const driveItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  webUrl: z.string().optional(),
  size: z.number().optional(),
});

export type DriveItem = z.infer<typeof driveItemSchema>;
