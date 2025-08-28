import { supabase, isSupabaseEnabled } from "@/lib/supabase/client"
import { getOutboxItems, removeFromOutbox, updateOutboxRetries } from "@/lib/db/operations"
import { db } from "@/lib/db/dexie"
import { eventBus } from "@/lib/events"
import type { Expense, OutboxItem } from "@/lib/types"

let syncInProgress = false

export async function syncExpenses() {
  if (!isSupabaseEnabled || syncInProgress) {
    return
  }

  syncInProgress = true

  try {
    const outboxItems = await getOutboxItems()

    if (outboxItems.length === 0) {
      return
    }

    eventBus.emit("sync:start", outboxItems.length)

    let successCount = 0
    let failedCount = 0

    for (const item of outboxItems) {
      try {
        await processOutboxItem(item)
        await removeFromOutbox(item.id)
        successCount++
      } catch (error) {
        console.error(`Failed to sync item ${item.id}:`, error)
        await updateOutboxRetries(item.id, item.retries + 1)
        failedCount++
      }
    }

    await syncAdditionalTables()

    eventBus.emit("sync:complete", { success: successCount, failed: failedCount })
  } catch (error) {
    console.error("Sync error:", error)
    eventBus.emit("sync:error", "Error durante la sincronización")
  } finally {
    syncInProgress = false
  }
}

async function syncAdditionalTables() {
  if (!supabase) return

  try {
    // Sync categories
    const categories = await db.categorias.toArray()
    for (const category of categories) {
      await supabase.from("categorias").upsert({
        id: category.id,
        categoria: category.categoria,
        subcategorias: category.subcategorias,
        usuario: category.usuario,
        updated_at: category.updated_at,
      })
    }

    // Sync templates
    const templates = await db.plantillas_gasto.toArray()
    for (const template of templates) {
      await supabase.from("plantillas_gasto").upsert({
        id: template.id,
        nombre: template.nombre,
        categoria: template.categoria,
        subcategoria: template.subcategoria,
        metodo_pago: template.metodo_pago,
        etiquetas: template.etiquetas,
        moneda: template.moneda,
        tipo_default: template.tipo_default,
        usuario: template.usuario,
      })
    }

    // Sync aliases
    const aliases = await db.alias_proveedor.toArray()
    for (const alias of aliases) {
      await supabase.from("alias_proveedor").upsert({
        id: alias.id,
        texto: alias.texto,
        categoria: alias.categoria,
        subcategoria: alias.subcategoria,
        usuario: alias.usuario,
      })
    }

    // Sync budgets
    const budgets = await db.presupuestos.toArray()
    for (const budget of budgets) {
      await supabase.from("presupuestos").upsert({
        id: budget.id,
        periodo: budget.periodo,
        categoria: budget.categoria,
        subcategoria: budget.subcategoria,
        monto_max: budget.monto_max,
        usuario: budget.usuario,
      })
    }

    // Sync ticket splits
    const splits = await db.ticket_splits.toArray()
    for (const split of splits) {
      await supabase.from("ticket_splits").upsert({
        id: split.id,
        gasto_id: split.gasto_id,
        participante: split.participante,
        porcentaje: split.porcentaje,
        monto: split.monto,
        es_mi_parte: split.es_mi_parte,
        reembolsable: split.reembolsable,
      })
    }
  } catch (error) {
    console.error("Error syncing additional tables:", error)
  }
}

async function processOutboxItem(item: OutboxItem) {
  if (!supabase) return

  const { expense_id, action, data } = item

  switch (action) {
    case "create":
      await createExpenseInSupabase(data)
      break
    case "update":
      await updateExpenseInSupabase(data)
      break
    case "delete":
      await deleteExpenseInSupabase(expense_id)
      break
  }

  // Update local sync status
  await db.gastos.update(expense_id, { sync_status: "synced" })
}

async function createExpenseInSupabase(expense: Expense) {
  if (!supabase) return

  // Upload files first if they exist
  const uploadedUrls = await uploadFiles(expense)

  const supabaseData = {
    id: expense.id,
    origen: expense.origen,
    fecha: expense.fecha,
    tipo: expense.tipo,
    categoria: expense.categoria,
    subcategoria: expense.subcategoria,
    proveedor: expense.proveedor,
    moneda: expense.moneda,
    total: expense.total,
    metodo_pago: expense.metodo_pago,
    etiquetas: expense.etiquetas,
    notas: expense.notas,
    url_imagen: uploadedUrls.imagen || expense.url_imagen,
    url_pdf: uploadedUrls.pdf || expense.url_pdf,
    url_xml: uploadedUrls.xml || expense.url_xml,
    ocr_text: expense.ocr_text,
    ocr_conf: expense.ocr_conf,
    ocr_version: expense.ocr_version,
    created_at: expense.created_at,
    updated_at: expense.updated_at,
  }

  const { error } = await supabase.from("gastos").insert(supabaseData)

  if (error) {
    throw new Error(`Failed to create expense in Supabase: ${error.message}`)
  }
}

async function updateExpenseInSupabase(expense: Expense) {
  if (!supabase) return

  // Upload files first if they exist
  const uploadedUrls = await uploadFiles(expense)

  const supabaseData = {
    origen: expense.origen,
    fecha: expense.fecha,
    tipo: expense.tipo,
    categoria: expense.categoria,
    subcategoria: expense.subcategoria,
    proveedor: expense.proveedor,
    moneda: expense.moneda,
    total: expense.total,
    metodo_pago: expense.metodo_pago,
    etiquetas: expense.etiquetas,
    notas: expense.notas,
    url_imagen: uploadedUrls.imagen || expense.url_imagen,
    url_pdf: uploadedUrls.pdf || expense.url_pdf,
    url_xml: uploadedUrls.xml || expense.url_xml,
    ocr_text: expense.ocr_text,
    ocr_conf: expense.ocr_conf,
    ocr_version: expense.ocr_version,
    updated_at: expense.updated_at,
  }

  const { error } = await supabase.from("gastos").update(supabaseData).eq("id", expense.id)

  if (error) {
    throw new Error(`Failed to update expense in Supabase: ${error.message}`)
  }
}

async function deleteExpenseInSupabase(expenseId: string) {
  if (!supabase) return

  const { error } = await supabase.from("gastos").delete().eq("id", expenseId)

  if (error) {
    throw new Error(`Failed to delete expense in Supabase: ${error.message}`)
  }
}

async function uploadFiles(expense: Expense): Promise<{
  imagen?: string
  pdf?: string
  xml?: string
}> {
  if (!supabase) return {}

  const uploadedUrls: { imagen?: string; pdf?: string; xml?: string } = {}

  const imageUrl = expense.url_imagen_local || expense.url_imagen

  // Upload image if it's a blob URL (local file)
  if (imageUrl && imageUrl.startsWith("blob:")) {
    try {
      const response = await fetch(imageUrl)
      const blob = await response.blob()

      // Convert to WebP if it's an image and compress
      const compressedBlob = await compressImage(blob)

      const fileName = `imgs/${expense.id}.webp`
      const { data, error } = await supabase.storage.from("gastos").upload(fileName, compressedBlob, {
        contentType: "image/webp",
        upsert: true,
      })

      if (error) {
        console.error("Error uploading image:", error)
      } else {
        const { data: publicUrl } = supabase.storage.from("gastos").getPublicUrl(fileName)
        uploadedUrls.imagen = publicUrl.publicUrl

        await db.gastos.update(expense.id, {
          url_imagen: publicUrl.publicUrl,
          url_imagen_local: undefined,
        })
      }
    } catch (error) {
      console.error("Error processing image:", error)
    }
  }

  // Similar logic for PDF and XML files would go here
  // For now, we'll just pass through existing URLs

  return uploadedUrls
}

async function compressImage(blob: Blob): Promise<Blob> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    const img = new Image()

    img.onload = () => {
      // Calculate new dimensions (max 1024px width/height)
      const maxSize = 1024
      let { width, height } = img

      if (width > height) {
        if (width > maxSize) {
          height = (height * maxSize) / width
          width = maxSize
        }
      } else {
        if (height > maxSize) {
          width = (width * maxSize) / height
          height = maxSize
        }
      }

      canvas.width = width
      canvas.height = height

      // Draw and compress
      ctx?.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (compressedBlob) => {
          resolve(compressedBlob || blob)
        },
        "image/webp",
        0.8, // 80% quality
      )
    }

    img.src = URL.createObjectURL(blob)
  })
}
