import type { MetadataRoute } from "next";

/** Lets people add FlowCrisp to the home screen, where it opens without browser bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "FlowCrisp",
    short_name: "FlowCrisp",
    description: "Plan, approve and publish your social content, with your AI or by hand.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    theme_color: "#f3efe6",
    background_color: "#faf8f3",
    icons: [
      { src: "/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/app-icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
