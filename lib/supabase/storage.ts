import { supabase, isSupabaseEnabled } from "./client"

export async function getSignedUrl(path: string): Promise<string | null> {
  if (!isSupabaseEnabled) return null

  try {
    const { data, error } = await supabase.storage.from("gastos").createSignedUrl(path, 3600)

    if (error) {
      console.error("Error creating signed URL:", error)
      return null
    }

    return data?.signedUrl ?? null
  } catch (error) {
    console.error("Error getting signed URL:", error)
    return null
  }
}

export async function uploadImage(file: Blob): Promise<string | null> {
  if (!isSupabaseEnabled) return null

  try {
    const path = `imgs/${crypto.randomUUID()}.webp`
    const { error } = await supabase.storage.from("gastos").upload(path, file, { upsert: true })

    if (error) {
      console.error("Error uploading image:", error)
      return null
    }

    return path
  } catch (error) {
    console.error("Error uploading image:", error)
    return null
  }
}
