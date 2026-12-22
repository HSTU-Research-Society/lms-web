import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { LeftSidepanel } from "@/components/LeftSidepanel";
import { Footer } from "@/components/Footer";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap"
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap"
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap"
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://lms.hsturs.me";

export const viewport: Viewport = {
  themeColor: "#156936",
  width: "device-width",
  initialScale: 1
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "HSTURS Academy",
  title: {
    default: "HSTURS Academy — HSTU Research Society",
    template: "%s | HSTURS Academy"
  },
  description:
    "An academic learning sanctuary by HSTU Research Society cultivating first-principles thinking, rigorous research methodology, and mentorship.",
  keywords: [
    "HSTU Research Society",
    "HSTURS",
    "HSTURS Academy",
    "HSTURS LMS",
    "Research Methodology",
    "Academic Mentorship",
    "Hajee Mohammad Danesh Science and Technology University"
  ],
  authors: [{ name: "HSTU Research Society" }],
  creator: "HSTU Research Society",
  publisher: "HSTU Research Society",
  alternates: {
    canonical: "/"
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/hsturs-logo.svg", type: "image/svg+xml" }
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/favicon.ico"]
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "HSTURS LMS"
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "HSTURS Academy",
    title: "HSTURS Academy — HSTU Research Society",
    description:
      "An academic learning sanctuary by HSTU Research Society cultivating first-principles thinking, rigorous research methodology, and mentorship.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "HSTURS Academy — HSTU Research Society"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "HSTURS Academy — HSTU Research Society",
    description:
      "An academic learning sanctuary by HSTU Research Society cultivating first-principles thinking, rigorous research methodology, and mentorship.",
    images: ["/og-image.png"]
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1
    }
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${instrument.variable} ${jetbrains.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-canvas text-ink antialiased selection:bg-cobalt/15 selection:text-cobalt">
        <GoogleAnalytics />
        <PwaRegistrar />
        <Navbar />
        <div className="flex flex-1">
          <LeftSidepanel />
          <main className="min-w-0 flex-1">{children}</main>
        </div>
        <Footer />
      </body>
    </html>
  );
}
