import { db } from "./db/dexie"
import { supabase, isSupabaseEnabled } from "./supabase/client"
import { uploadImage } from "./supabase/storage"
import { eventBus } from "./events"

export interface OutboxItem {
  id?: number
  gasto: any
  imageFile?: Blob
  imageLocalUrl?: string
  attempts: number
  created_at: Date
}

let isProcessing = false

export async function queueExpense(gasto: any, imageFile?: Blob, imageLocalUrl?: string) {
  const item: OutboxItem = {
    gasto,
    imageFile,
    imageLocalUrl,
    attempts: 0,
    created_at: new Date(),
  }

  await db.outbox.add(item)
  console.log("[v0] Expense queued for retry")
}

export async function processOutbox() {
  if (isProcessing || !isSupabaseEnabled || !navigator.onLine) {
    return
  }

  isProcessing = true

  try {
    const items = await db.outbox.orderBy("created_at").toArray()

    for (const item of items) {
      try {
        let imagePath = item.gasto.url_imagen

        // Upload image if pending
        if (item.imageFile && !imagePath) {
          imagePath = await uploadImage(item.imageFile)
          if (imagePath) {
            item.gasto.url_imagen = imagePath
            // Clean up local URL
            if (item.imageLocalUrl) {
              URL.revokeObjectURL(item.imageLocalUrl)
            }
          }
        }

        // Insert expense
        const { error } = await supabase.from("gastos").insert([
          {
            usuario: getUsuarioActual(),
            origen: "manual",
            ...item.gasto,
          },
        ])

        if (error) {
          throw error
        }

        // Success - remove from outbox
        await db.outbox.delete(item.id!)
        eventBus.emit("sync-success", { message: "Gasto sincronizado" })
      } catch (error) {
        console.error("[v0] Failed to process outbox item:", error)

        // Update attempts
        await db.outbox.update(item.id!, {
          attempts: item.attempts + 1,
        })

        // Remove if too many attempts
        if (item.attempts >= 3) {
          await db.outbox.delete(item.id!)
          eventBus.emit("sync-error", { message: "Error al sincronizar gasto" })
        }
      }
    }
  } finally {
    isProcessing = false
  }
}

export function getUsuarioActual(): string {
  return localStorage.getItem("usuario") || "default"
}

export function setUsuarioActual(usuario: string) {
  localStorage.setItem("usuario", usuario)
}

// Auto-process outbox on various events
if (typeof window !== "undefined") {
  window.addEventListener("online", processOutbox)
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      processOutbox()
    }
  })

  // Process on app start
  setTimeout(processOutbox, 1000)
}
