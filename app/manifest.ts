import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ಕೌಶಲಸೇತು | KaushalaSetu",
    short_name: "ಕೌಶಲಸೇತು",
    description:
      "Digital Heritage and Business Empowerment Platform for Traditional Artisans",
    start_url: "/",
    display: "standalone",
    background_color: "#faf7f2",
    theme_color: "#1c2536",
    icons: [
      {
        src: "/brand/kaushalasetu-emblem.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
