"use client"

import * as React from "react"
import { Toast, ToastContainer } from "@/components/ui/toast"
import { eventBus } from "@/lib/events"

interface ToastData {
  id: string
  title?: string
  description?: string
  variant?: "default" | "destructive"
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastData[]>([])

  const addToast = React.useCallback((toast: Omit<ToastData, "id">) => {
    const id = Math.random().toString(36).substr(2, 9)
    setToasts((prev) => [...prev, { ...toast, id }])
  }, [])

  const removeToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  React.useEffect(() => {
    const handleSyncStart = (count: number) => {
      addToast({
        title: "Sincronizando...",
        description: `${count} elementos pendientes`,
      })
    }

    const handleSyncComplete = ({ success, failed }: { success: number; failed: number }) => {
      if (failed > 0) {
        addToast({
          title: "Sincronización parcial",
          description: `${success} exitosos, ${failed} fallidos`,
          variant: "destructive",
        })
      } else {
        addToast({
          title: "Sincronización completa",
          description: `${success} elementos sincronizados`,
        })
      }
    }

    const handleSyncError = (error: string) => {
      addToast({
        title: "Error de sincronización",
        description: error,
        variant: "destructive",
      })
    }

    eventBus.on("sync:start", handleSyncStart)
    eventBus.on("sync:complete", handleSyncComplete)
    eventBus.on("sync:error", handleSyncError)

    return () => {
      eventBus.off("sync:start", handleSyncStart)
      eventBus.off("sync:complete", handleSyncComplete)
      eventBus.off("sync:error", handleSyncError)
    }
  }, [addToast])

  return (
    <>
      {children}
      <ToastContainer>
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
        ))}
      </ToastContainer>
    </>
  )
}
