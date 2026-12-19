import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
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

export const metadata: Metadata = {
  title: "HSTU Research Society — The Pursuit of Inquiry",
  description:
    "An invite-only academic sanctuary by HSTU Research Society cultivating first-principles thinking, rigorous methodology, and honest discovery."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${instrument.variable} ${jetbrains.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-canvas text-ink antialiased selection:bg-cobalt/15 selection:text-cobalt">
        <GoogleAnalytics />
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-7 text-xs text-muted sm:flex-row">
            <p>© {new Date().getFullYear()} HSTU Research Society</p>
            <div className="flex items-center gap-5">
              <a href="/verify" className="hover:text-cobalt">
                Verify Certificate
              </a>
              <a href="/support" className="hover:text-cobalt">
                Contact Support
              </a>
              <span className="hidden font-mono text-[11px] tracking-wider text-slate-400 sm:inline">
                AD ASTRA PER SCIENTIAM
              </span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
