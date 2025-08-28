"use client"

import * as React from "react"
import { Badge } from "@/components/ui/badge"
import { Wifi, WifiOff, Cloud, CloudOff } from "lucide-react"
import { isSupabaseEnabled } from "@/lib/supabase/client"
import { getOutboxItems } from "@/lib/db/operations"

export function SyncStatus() {
  const [isOnline, setIsOnline] = React.useState(navigator.onLine)
  const [pendingCount, setPendingCount] = React.useState(0)

  React.useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(navigator.onLine)
    const updatePendingCount = async () => {
      if (isSupabaseEnabled) {
        const items = await getOutboxItems()
        setPendingCount(items.length)
      }
    }

    window.addEventListener("online", updateOnlineStatus)
    window.addEventListener("offline", updateOnlineStatus)

    // Update pending count periodically
    updatePendingCount()
    const interval = setInterval(updatePendingCount, 10000) // Every 10 seconds

    return () => {
      window.removeEventListener("online", updateOnlineStatus)
      window.removeEventListener("offline", updateOnlineStatus)
      clearInterval(interval)
    }
  }, [])

  if (!isSupabaseEnabled) {
    return (
      <Badge variant="outline" className="gap-1">
        <CloudOff className="h-3 w-3" />
        Solo Local
      </Badge>
    )
  }

  return (
    <div className="flex gap-2">
      <Badge variant={isOnline ? "default" : "destructive"} className="gap-1">
        {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
        {isOnline ? "En línea" : "Sin conexión"}
      </Badge>

      {pendingCount > 0 && (
        <Badge variant="outline" className="gap-1">
          <Cloud className="h-3 w-3" />
          {pendingCount} pendientes
        </Badge>
      )}
    </div>
  )
}
