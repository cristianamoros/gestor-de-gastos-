"use client"

import { useEffect } from "react"
import { initializeDatabase } from "@/lib/db/dexie"
import { useExpenseStore } from "@/lib/store/expense-store"

export function useDatabase() {
  const { loadCategories, loadSettings } = useExpenseStore()

  useEffect(() => {
    const init = async () => {
      try {
        await initializeDatabase()
        await loadCategories()
        await loadSettings()
      } catch (error) {
        console.error("Error initializing database:", error)
      }
    }

    init()
  }, [loadCategories, loadSettings])
}
