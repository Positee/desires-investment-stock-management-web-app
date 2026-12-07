import type { Metadata } from "next";
import { ArrowLeft, KeyRound } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center px-6 py-12">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand-orange">
          <KeyRound className="size-7 text-brand-black" aria-hidden />
        </span>
        <div>
          <h1 className="font-heading text-3xl text-brand-espresso">Forgot your password?</h1>
          <p className="mt-3 text-brand-brown">
            Ask a super admin to reset it for you. Once it&apos;s reset, sign in with your
            username and the new password.
          </p>
        </div>
        <ButtonLink href="/login" variant="secondary">
          <ArrowLeft className="size-4" aria-hidden />
          Back to sign in
        </ButtonLink>
      </div>
    </main>
  );
}
