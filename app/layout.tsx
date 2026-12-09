import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Noto_Sans_Kannada,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/providers/language-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

const notoKannada = Noto_Sans_Kannada({
  variable: "--font-kannada",
  subsets: ["kannada", "latin"],
  weight: ["400", "500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ),
  title: "ಕೌಶಲಸೇತು | KaushalaSetu",
  description:
    "ಪಾರಂಪರಿಕ ಕುಶಲಕರ್ಮಿಗಳ ಡಿಜಿಟಲ್ ಪರಂಪರೆ ಮತ್ತು ವ್ಯಾಪಾರ ಸಬಲೀಕರಣ ವೇದಿಕೆ — Digital Heritage & Business Empowerment Platform for Traditional Artisans",
  openGraph: {
    title: "ಕೌಶಲಸೇತು | KaushalaSetu",
    description:
      "Digital Heritage and Business Empowerment Platform for Traditional Artisans",
    images: [
      {
        url: "/brand/kaushalasetu-logo.png",
        width: 1536,
        height: 1024,
        alt: "KaushalaSetu Official Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ಕೌಶಲಸೇತು | KaushalaSetu",
    description:
      "Digital Heritage and Business Empowerment Platform for Traditional Artisans",
    images: ["/brand/kaushalasetu-logo.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="kn"
      className={`${notoKannada.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#faf7f2] text-[#1c2536]">
        <LanguageProvider initialLocale="kn">
          <AuthProvider>
            <Suspense fallback={<div className="h-16 border-b border-[#e2d8c8] bg-[#faf7f2]" />}>
              <Navbar />
            </Suspense>
            <main className="flex-1">{children}</main>
            <Footer />
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
