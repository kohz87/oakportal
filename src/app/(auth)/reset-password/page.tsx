import { peekResetEmail } from "@/server/auth/peek-reset-email";
import { ResetPasswordForm } from "./ResetPasswordForm";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const email = await peekResetEmail(token ?? "");
  return <ResetPasswordForm token={token ?? ""} email={email} />;
}
