import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import "./globals.css"
import { ToastProvider } from "@/components/toast-provider"
import { DatabaseInitializer } from "@/components/database-initializer"
import { SyncProvider } from "@/components/sync-provider"
import { InstallPrompt } from "@/components/install-prompt"

export const metadata: Metadata = {
  title: "Gestor de Gastos",
  description: "Aplicación para gestionar gastos personales y empresariales",
  generator: "Next.js",
  manifest: "/manifest.json",
  keywords: ["gastos", "finanzas", "presupuesto", "expenses"],
  authors: [{ name: "Expense Tracker" }],
  viewport: "minimum-scale=1, initial-scale=1, width=device-width, shrink-to-fit=no, viewport-fit=cover",
  icons: [
    { rel: "apple-touch-icon", url: "/icon-192x192.png" },
    { rel: "icon", url: "/icon-192x192.png" },
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Gestor de Gastos",
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "default",
    "apple-mobile-web-app-title": "Gestor de Gastos",
    "application-name": "Gestor de Gastos",
    "msapplication-TileColor": "#000000",
    "msapplication-tap-highlight": "no",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <ToastProvider>
          <SyncProvider>
            <DatabaseInitializer>
              {children}
              <InstallPrompt />
            </DatabaseInitializer>
          </SyncProvider>
        </ToastProvider>
      </body>
    </html>
  )
}
