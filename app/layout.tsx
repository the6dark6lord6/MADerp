import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { DevModeProvider } from "@/lib/contexts/DevModeContext";
import { ClientDevModeBadge } from "@/components/debug/ClientDevModeBadge";

export const metadata: Metadata = {
  title: "MAD Services - CRM",
  description: "Système de gestion d'interventions mobiles pour MAD Services",
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'MAD Services',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#2563eb',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="antialiased">
        <DevModeProvider>
          {children}
          <ClientDevModeBadge />
        </DevModeProvider>
      </body>
    </html>
  );
}
