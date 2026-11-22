import type { MetadataRoute } from "next";

// Basic web app manifest so "Add to Home Screen" works; offline support (full PWA) is phase 2.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "InterPass · International School News", short_name: "InterPass", start_url: "/", display: "standalone",
    background_color: "#f6f8fb", theme_color: "#082449", icons: [{ src: "/icon.png", sizes: "64x64", type: "image/png" }],
  };
}
