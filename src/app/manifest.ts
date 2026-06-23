import type { MetadataRoute } from "next";
import { SPARK_BRAND } from "@/lib/sparkBrand";

/**
 * Web App Manifest for the Uber Eats Driver PWA. Fixed brand identity —
 * the restaurant mix lives inside each trip, not in the manifest.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name:             SPARK_BRAND.pwaName,
    short_name:       SPARK_BRAND.pwaShort,
    description:      "Uber Eats Driver — restaurant pickup deliveries.",
    start_url:        "/home",
    display:          "standalone",
    background_color: "#ffffff",
    theme_color:      SPARK_BRAND.primary,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
