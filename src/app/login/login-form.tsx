"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { authClient } from "@/lib/auth-client";

export function LoginForm() {
  const router = useRouter();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const PasswordVisibilityIcon = isPasswordVisible ? EyeOff : Eye;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setIsSigningIn(true);
    setErrorMessage(null);

    try {
      const { error } = await authClient.signIn.username({
        username: String(formData.get("username")),
        password: String(formData.get("password")),
      });

      if (error) {
        setErrorMessage(error.message ?? "We couldn't sign you in. Please try again.");
        setIsSigningIn(false);
        return;
      }

      router.replace("/");
    } catch {
      setErrorMessage("The sign-in service is unavailable. Please restart the app server and try again.");
      setIsSigningIn(false);
    }
  }

  return (
    <form action="/login" method="post" className="flex flex-col gap-6" onSubmit={handleSubmit}>
      <TextField
        id="username"
        name="username"
        label="Username"
        placeholder="Enter your username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
      />

      <div className="flex flex-col gap-3">
        <TextField
          id="password"
          name="password"
          label="Password"
          type={isPasswordVisible ? "text" : "password"}
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          endAdornment={
            <button
              type="button"
              onClick={() => setIsPasswordVisible((visible) => !visible)}
              aria-label={isPasswordVisible ? "Hide password" : "Show password"}
              aria-pressed={isPasswordVisible}
              className="rounded-md p-2 text-brand-espresso/60 transition-colors hover:text-brand-espresso focus-visible:outline-2 focus-visible:outline-brand-orange"
            >
              <PasswordVisibilityIcon className="size-5" aria-hidden />
            </button>
          }
        />
        <Link
          href="/forgot-password"
          className="self-start rounded-sm text-sm font-medium text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
        >
          Forgot password?
        </Link>
      </div>

      <p role="alert" className="-my-2 min-h-5 text-sm text-status-error">
        {errorMessage}
      </p>

      <Button type="submit" disabled={isSigningIn}>
        {isSigningIn ? (
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
        ) : (
          <LogIn className="size-5" aria-hidden />
        )}
        {isSigningIn ? "Signing in…" : "Sign in"}
      </Button>

      <p className="text-center text-sm text-brand-brown">
        Need an account? Ask your administrator.
      </p>
    </form>
  );
}
