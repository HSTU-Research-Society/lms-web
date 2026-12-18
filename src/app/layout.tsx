import type { Metadata } from "next";
import Script from "next/script";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "LMS",
  description: "Lean invite-only learning platform"
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  let profile: { email?: string; full_name?: string; avatar_url?: string } | null = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("email, full_name, avatar_url")
      .eq("id", user.id)
      .single();
    profile = data ?? { email: user.email };
  }

  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const gaScriptBase = process.env.NEXT_PUBLIC_GA_SCRIPT_BASE;

  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        {gaId && gaScriptBase && (
          <>
            <Script src={`${gaScriptBase}?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
          </>
        )}
        <Navbar user={profile} />
        <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
