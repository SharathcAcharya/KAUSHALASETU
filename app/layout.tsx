import type { Metadata } from "next";
import { Suspense } from "react";
import {
  Noto_Sans_Kannada,
  Plus_Jakarta_Sans,
  Cormorant_Garamond,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/providers/language-provider";
import { AuthProvider } from "@/components/providers/auth-provider";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { OnlineStatus } from "@/components/pwa/online-status";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const notoKannada = Noto_Sans_Kannada({
  variable: "--font-kannada",
  subsets: ["kannada", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-latin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-editorial",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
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
      className={`${notoKannada.variable} ${plusJakarta.variable} ${cormorantGaramond.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f5f1e8] text-[#1f211f]">
        <LanguageProvider initialLocale="kn">
          <AuthProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#1f211f] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#fcfaf5]"
            >
              Skip to main content
            </a>
            <OnlineStatus />
            <Suspense fallback={<div className="h-[var(--header-height)] border-b border-[#dcd4c4] bg-[#f5f1e8]" />}>
              <Navbar />
            </Suspense>
            <main id="main-content" className="flex-1">{children}</main>
            <InstallPrompt />
            <Footer />
          </AuthProvider>
        </LanguageProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
