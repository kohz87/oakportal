import { z } from "zod";

// A secret setting. It defaults to "" on input, and the save step fills it from the saved connector when it is blank.
export const secretText = z.string().max(1000).default("");
