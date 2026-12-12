import type { sendMail } from "@/lib/mail/send-mail";

// Sends as the real function does (into the test outbox) but reports the mode as smtp, so a test covers the emailed path with no network.
export function leaving(send: typeof sendMail): typeof sendMail {
  return async (ctx, msg) => {
    const result = await send(ctx, msg);
    return { ...result, mode: "smtp" };
  };
}
