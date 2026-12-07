import type { Metadata } from "next";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

const companyWebsite = "https://www.desires-limited.com/";

const paletteSwatches = [
  "bg-brand-orange ring-2 ring-surface-cream",
  "bg-brand-black",
  "bg-brand-brown",
  "bg-brand-tan",
  "bg-brand-espresso",
];

const pulseRings = [
  "border-surface-cream [animation-delay:0s]",
  "border-brand-tan [animation-delay:-1.5s]",
  "border-brand-brown [animation-delay:-3s]",
  "border-brand-espresso [animation-delay:-4.5s]",
];

const halftoneDots =
  "absolute inset-0 bg-[radial-gradient(circle,rgb(66_31_5/0.32)_1.2px,transparent_1.8px)] bg-size-[14px_14px]";

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-1">
      <aside className="relative hidden flex-col overflow-hidden bg-brand-orange p-12 text-brand-black lg:flex lg:w-[55%]">
        <div
          aria-hidden
          className={`${halftoneDots} mask-[radial-gradient(ellipse_at_top_right,black,transparent_55%)]`}
        />
        <div
          aria-hidden
          className={`${halftoneDots} mask-[radial-gradient(ellipse_at_bottom_left,black,transparent_45%)]`}
        />

        <p className="relative text-sm font-medium text-brand-espresso">
          Sales, inventory and records, all in one place.
        </p>

        <div aria-hidden className="relative flex flex-1 items-center justify-center">
          <div className="relative size-[440px]">
            <div className="absolute inset-0 rounded-full border border-brand-espresso/10" />
            <div className="absolute inset-[70px] rounded-full border border-brand-espresso/10" />
            {pulseRings.map((ringClasses) => (
              <div
                key={ringClasses}
                className={`absolute inset-0 animate-pulse-ring rounded-full border-2 motion-reduce:hidden ${ringClasses}`}
              />
            ))}
            <div className="absolute inset-[140px] flex items-center justify-center rounded-full bg-surface-cream ring-1 ring-brand-espresso/15">
              <Image
                src="/brand/desires-d.png"
                alt=""
                width={111}
                height={66}
                preload
                className="w-24"
              />
            </div>
          </div>
        </div>

        <div className="relative">
          <p className="font-heading text-4xl leading-tight">
            Desires Investment Limited
          </p>
          <p className="mt-2 text-brand-espresso">
            Information Technology Consultants
          </p>
          <div aria-hidden className="mt-8 flex gap-2">
            {paletteSwatches.map((swatchClasses) => (
              <span
                key={swatchClasses}
                className={`size-4 rounded-full ring-1 ring-brand-espresso/25 ${swatchClasses}`}
              />
            ))}
          </div>
        </div>
      </aside>

      <main className="flex flex-1 flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center gap-1 lg:invisible">
          <Image
            src="/brand/desires-mark.png"
            alt=""
            width={176}
            height={176}
            className="size-10"
          />
          <span className="text-lg font-medium text-brand-espresso">
            esires Investment Limited
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">
            <h1 className="font-heading text-4xl text-brand-espresso">Sign in</h1>
            <p className="mt-2 text-brand-brown">
              Enter your username and password to continue.
            </p>
            <div className="mt-10">
              <LoginForm />
            </div>
          </div>
        </div>

        <footer className="flex items-center justify-between gap-4 text-xs text-brand-espresso/70">
          <p>© Desires Investment Limited</p>
          <a
            href={companyWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 rounded-sm font-medium text-brand-brown underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
          >
            desires-limited.com
            <ArrowUpRight className="size-3.5" aria-hidden />
          </a>
        </footer>
      </main>
    </div>
  );
}
