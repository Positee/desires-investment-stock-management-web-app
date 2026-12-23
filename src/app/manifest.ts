import type { MetadataRoute } from "next";
import { APP_DESCRIPTION, APP_SHORT_NAME, COMPANY_NAME, SURFACE_CREAM_HEX } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: COMPANY_NAME,
    short_name: APP_SHORT_NAME,
    description: APP_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: SURFACE_CREAM_HEX,
    theme_color: SURFACE_CREAM_HEX,
    icons: [
      { src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
