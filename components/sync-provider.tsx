"use client"

import * as React from "react"
import { startSyncScheduler, stopSyncScheduler } from "@/lib/sync/scheduler"
import { isSupabaseEnabled } from "@/lib/supabase/client"

export function SyncProvider({ children }: { children: React.ReactNode }) {
  React.useEffect(() => {
    if (isSupabaseEnabled) {
      startSyncScheduler()
      return () => {
        stopSyncScheduler()
      }
    }
  }, [])

  return <>{children}</>
}
