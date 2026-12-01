import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { peekResetEmail } from "@/server/auth/peek-reset-email";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const metadata: Metadata = { title: "Reset password · Oakportal" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const email = await peekResetEmail(token ?? "");
  if (!email) {
    return (
      <AuthCard title="Choose a new password">
        <AuthNotice tone="bad" title="This reset link is not valid" text="It may have expired or already been used." />
        <ButtonLink href="/forgot-password" variant="primary">
          Ask for a new link
        </ButtonLink>
      </AuthCard>
    );
  }
  return <ResetPasswordForm token={token ?? ""} email={email} />;
}
