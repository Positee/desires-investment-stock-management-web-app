import type { ComponentProps } from "react";
import Link from "next/link";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "regular" | "small";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-brand-orange text-brand-black hover:bg-brand-tan",
  secondary: "border border-brand-espresso/20 text-brand-espresso hover:border-brand-espresso/40",
  ghost: "text-brand-brown hover:bg-brand-espresso/5",
};

const sizeClasses: Record<ButtonSize, string> = {
  regular: "h-12 px-6",
  small: "h-9 px-4 text-sm whitespace-nowrap",
};

export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "regular") {
  return `inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange disabled:cursor-not-allowed disabled:opacity-60 ${sizeClasses[size]} ${variantClasses[variant]}`;
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...buttonProps
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type={type} className={`${buttonClasses(variant, size)} ${className ?? ""}`} {...buttonProps} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  ...linkProps
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={`${buttonClasses(variant, size)} ${className ?? ""}`} {...linkProps} />;
}
