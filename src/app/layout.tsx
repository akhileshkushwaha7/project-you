import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { AppShell } from "@/components/AppShell";
import { ServiceWorker } from "@/components/ServiceWorker";

// Fonts are bundled with the app (no build-time download, works offline as a PWA)
const sans = localFont({ src: "./fonts/inter-var.woff2", variable: "--font-sans", display: "swap", weight: "100 900" });
const display = localFont({ src: "./fonts/fraunces-var.woff2", variable: "--font-display", display: "swap", weight: "100 900" });

export const metadata: Metadata = {
  title: "Project You",
  description: "Your greatest project — a calm, personal life planner.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Project You", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#07080b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="font-sans">
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
