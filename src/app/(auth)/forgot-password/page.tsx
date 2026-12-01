import type { Metadata } from "next";
import { readMailStatus } from "@/lib/mail/mail-status";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password · Oakportal" };

// Email counts as on only when MAIL_MODE is smtp; the default (outbox) and a bad value keep reset links on the server.
export default function ForgotPasswordPage() {
  return <ForgotPasswordForm mailOn={readMailStatus() === "smtp"} />;
}
