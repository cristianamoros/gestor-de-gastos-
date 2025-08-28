"use client"

import type React from "react"

import { useDatabase } from "@/lib/hooks/use-database"

export function DatabaseInitializer({ children }: { children: React.ReactNode }) {
  useDatabase()
  return <>{children}</>
}
