import type { ComponentProps } from "react";
import Link from "next/link";

type ButtonVariant = "primary" | "secondary" | "ghost";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-brand-orange text-brand-black hover:bg-brand-tan",
  secondary: "border border-brand-espresso/20 text-brand-espresso hover:border-brand-espresso/40",
  ghost: "text-brand-brown hover:bg-brand-espresso/5",
};

export function buttonClasses(variant: ButtonVariant = "primary") {
  return `inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange disabled:cursor-not-allowed disabled:opacity-60 ${variantClasses[variant]}`;
}

export function Button({
  variant,
  className,
  type = "button",
  ...buttonProps
}: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button type={type} className={`${buttonClasses(variant)} ${className ?? ""}`} {...buttonProps} />;
}

export function ButtonLink({
  variant,
  className,
  ...linkProps
}: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link className={`${buttonClasses(variant)} ${className ?? ""}`} {...linkProps} />;
}
