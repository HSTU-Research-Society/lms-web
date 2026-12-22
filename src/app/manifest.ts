import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HSTURS Academy — HSTU Research Society LMS",
    short_name: "HSTURS LMS",
    description:
      "An academic learning sanctuary by HSTU Research Society cultivating first-principles thinking, rigorous research methodology, and mentorship.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F2F1EA",
    theme_color: "#156936",
    categories: ["education", "books", "productivity"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any"
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any"
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable"
      },
      {
        src: "/hsturs-logo.svg",
        sizes: "any",
        type: "image/svg+xml"
      }
    ]
  };
}
