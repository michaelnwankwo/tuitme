import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TuitMe — Find your people. Learn better.",
    short_name: "TuitMe",
    description:
      "Matric-verified campus peer tutoring, course-based matching, and a Study Hall that starts fresh every Monday.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8F8",
    theme_color: "#6B1D2F",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any"
      },
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any"
      }
    ]
  };
}
