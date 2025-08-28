import { syncExpenses } from "./queue"

let syncInterval: NodeJS.Timeout | null = null
let isOnline = true

export function startSyncScheduler() {
  // Initial sync
  if (navigator.onLine) {
    syncExpenses()
  }

  // Set up periodic sync (every 5 minutes when online)
  syncInterval = setInterval(
    () => {
      if (navigator.onLine) {
        syncExpenses()
      }
    },
    5 * 60 * 1000,
  )

  // Listen for online/offline events
  window.addEventListener("online", handleOnline)
  window.addEventListener("offline", handleOffline)
  window.addEventListener("visibilitychange", handleVisibilityChange)
}

export function stopSyncScheduler() {
  if (syncInterval) {
    clearInterval(syncInterval)
    syncInterval = null
  }

  window.removeEventListener("online", handleOnline)
  window.removeEventListener("offline", handleOffline)
  window.removeEventListener("visibilitychange", handleVisibilityChange)
}

function handleOnline() {
  if (!isOnline) {
    isOnline = true
    // Sync when coming back online
    setTimeout(() => {
      syncExpenses()
    }, 1000) // Small delay to ensure connection is stable
  }
}

function handleOffline() {
  isOnline = false
}

function handleVisibilityChange() {
  if (document.visibilityState === "visible" && navigator.onLine) {
    // Sync when app becomes visible and online
    syncExpenses()
  }
}
