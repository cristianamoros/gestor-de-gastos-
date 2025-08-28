"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Smartphone, Monitor } from "lucide-react"

export function PWAStatus() {
  const [isInstalled, setIsInstalled] = React.useState(false)
  const [installSource, setInstallSource] = React.useState<"standalone" | "browser" | "unknown">("unknown")

  React.useEffect(() => {
    const checkInstallStatus = () => {
      // Check if running as installed PWA
      const isStandalone = window.matchMedia("(display-mode: standalone)").matches
      const isInWebAppiOS = (window.navigator as any).standalone === true
      const isInWebAppChrome = window.matchMedia("(display-mode: standalone)").matches

      if (isStandalone || isInWebAppiOS || isInWebAppChrome) {
        setIsInstalled(true)
        setInstallSource("standalone")
      } else {
        setIsInstalled(false)
        setInstallSource("browser")
      }
    }

    checkInstallStatus()

    // Listen for display mode changes
    const mediaQuery = window.matchMedia("(display-mode: standalone)")
    mediaQuery.addEventListener("change", checkInstallStatus)

    return () => {
      mediaQuery.removeEventListener("change", checkInstallStatus)
    }
  }, [])

  return (
    <Badge variant={isInstalled ? "default" : "outline"} className="gap-1">
      {isInstalled ? <Smartphone className="h-3 w-3" /> : <Monitor className="h-3 w-3" />}
      {isInstalled ? "App Instalada" : "Navegador Web"}
    </Badge>
  )
}
