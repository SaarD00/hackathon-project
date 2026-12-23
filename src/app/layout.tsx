import type { Metadata } from "next";
import { Inter, Geist_Mono, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { ConvexAuthNextjsServerProvider } from "@convex-dev/auth/nextjs/server";
import { ConvexClientProvider } from "@/convex/provider";
import "./globals.css";
import { ThemeProvider } from "@/theme/provider";
import { Toaster } from "@/components/ui/sonner";
import ReduxProvider from "@/redux/provider";
import { ProfileQuery } from "@/convex/query.config";
import { ConvexUserRaw, normalizeProfile } from "@/types/user";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jakarta",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Drawply — The Infinity Canvas for Product Teams",
    template: "%s | Drawply",
  },
  applicationName: "Drawply",
  description:
    "Design visually, generate production-ready code instantly. Drawply bridges the gap between layout and code with zero friction.",
  openGraph: {
    title: "Drawply — The Infinity Canvas for Product Teams",
    description:
      "Design visually, generate production-ready code instantly. Drawply bridges the gap between layout and code with zero friction.",
    siteName: "Drawply",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Drawply — The Infinity Canvas for Product Teams",
    description:
      "Design visually, generate production-ready code instantly. Drawply bridges the gap between layout and code with zero friction.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const rawProfile = await ProfileQuery()
  const profile = normalizeProfile(rawProfile._valueJSON as unknown as ConvexUserRaw | null)
  return (
    <ConvexAuthNextjsServerProvider>
      <html lang="en" suppressHydrationWarning className="bg-background scroll-smooth">
        <head>
          <link
            href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
            rel="stylesheet"
          />
        </head>
        <body
          className={`${inter.className} ${inter.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} ${geistMono.variable} antialiased`}
        >
          <ConvexClientProvider>

            <ThemeProvider
              attribute="class"
              defaultTheme="dark"
              enableSystem
              disableTransitionOnChange>
              <ReduxProvider preloadedState={{ profile: profile }} >

                {children}
                <Toaster />
              </ReduxProvider>
            </ThemeProvider>
          </ConvexClientProvider>
        </body>
      </html>
    </ConvexAuthNextjsServerProvider>
  );
}
