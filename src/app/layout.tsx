import type { Metadata } from "next";
import { Lato, Ubuntu } from "next/font/google";
import "./globals.css";

const ubuntu = Ubuntu({
  variable: "--font-ubuntu",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
});

const lato = Lato({
  variable: "--font-lato",
  weight: "900",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: "%s | Desires Investment Limited",
    default: "Desires Investment Limited",
  },
  description: "Sales, inventory and records for Desires Investment Limited.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${ubuntu.variable} ${lato.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
