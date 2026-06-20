import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { SessionProvider } from "next-auth/react";

import { ToastHost } from "@/components/providers/ToastHost";
import { auth } from "@/lib/auth";

import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FitTrack AI",
  description: "Personal fitness tracking",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="en" className={dmSans.variable}>
      <body className={`${dmSans.className} min-h-screen antialiased`}>
        <SessionProvider session={session}>
          {children}
          <ToastHost />
        </SessionProvider>
      </body>
    </html>
  );
}
