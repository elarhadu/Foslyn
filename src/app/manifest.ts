import type { MetadataRoute } from "next";

// Chrome and Edge offer "Install" when the manifest has 192 and 512 px icons and a standalone display.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Foslyn Stock",
    short_name: "Foslyn",
    description: "Stock, Sunda orders and cash for Foslyn",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f3f4f7",
    theme_color: "#4c6ef5",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
