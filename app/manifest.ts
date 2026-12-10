import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KaushalaSetu – Digital Heritage and Business Empowerment",
    short_name: "KaushalaSetu",
    description:
      "ಕೌಶಲಸೇತು — ಪಾರಂಪರಿಕ ಕುಶಲಕರ್ಮಿಗಳ ಡಿಜಿಟಲ್ ಪರಂಪರೆ ಮತ್ತು ವ್ಯಾಪಾರ ಸಬಲೀಕರಣ ವೇದಿಕೆ",
    start_url: "/",
    display: "standalone",
    orientation: "portrait-primary",
    theme_color: "#A98445",
    background_color: "#F5F1E8",
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
