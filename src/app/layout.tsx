import type { Metadata, Viewport } from "next";
import { Lato, Ubuntu } from "next/font/google";
import { APP_DESCRIPTION, APP_SHORT_NAME, COMPANY_NAME, SURFACE_CREAM_HEX } from "@/lib/brand";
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
    template: `%s | ${COMPANY_NAME}`,
    default: COMPANY_NAME,
  },
  description: APP_DESCRIPTION,
  appleWebApp: { title: APP_SHORT_NAME },
};

export const viewport: Viewport = {
  themeColor: SURFACE_CREAM_HEX,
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
