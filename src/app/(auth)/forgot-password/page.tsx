import type { Metadata } from "next";
import { connection } from "next/server";
import { readSignInMailOn } from "@/lib/mail/read-sign-in-mail-on";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password · Oakportal" };

// Email counts as on when MAIL_MODE is smtp, or unset with Microsoft 365 sending set up; an outbox or bad value keeps reset links on the server.
// It reads the database, so it is rendered for each request, never frozen at build time.
export default async function ForgotPasswordPage() {
  await connection();
  return <ForgotPasswordForm mailOn={await readSignInMailOn()} />;
}
