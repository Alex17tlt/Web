import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { PostHogIdentity } from "@/components/AccountOnlyFooter";
import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/auth/session";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext", "cyrillic", "greek"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(config.appUrl), // makes og:image URLs absolute
  title: "IQBrisk",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const messages = await getMessages();
  const themeCookie = (await cookies()).get("iqb_theme")?.value;
  const user = await getCurrentUser();
  const isDark = themeCookie === "dark";

  return (
    <html lang={locale} className={`${inter.variable} ${isDark ? "dark" : ""}`.trim()} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("iqb_theme");var d=document.documentElement;if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){d.classList.add("dark")}else if(t==="light"){d.classList.remove("dark")}}catch(e){}})();`,
          }}
        />
      </head>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla) inject attributes into <body> */}
      <body suppressHydrationWarning className="min-h-screen font-sans text-ink antialiased">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <PostHogIdentity
            user={
              user
                ? { id: user.id, email: user.email, username: user.username, locale: user.locale }
                : null
            }
          />
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}