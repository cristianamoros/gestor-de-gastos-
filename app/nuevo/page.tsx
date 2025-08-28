"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ExpenseForm } from "@/components/expense-form"
import { ArrowLeft, Camera, FileText } from "lucide-react"
import { useExpenseStore } from "@/lib/store/expense-store"
import Link from "next/link"

export default function NuevoGastoPage() {
  const router = useRouter()
  const { addExpense } = useExpenseStore()
  const [mode, setMode] = React.useState<"select" | "manual">("select")

  const handleManualSubmit = async (data: any) => {
    try {
      await addExpense(data)
      router.push("/historial")
    } catch (error) {
      console.error("Error creating expense:", error)
    }
  }

  if (mode === "manual") {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-md mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="sm" onClick={() => setMode("select")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h1 className="text-2xl font-bold">Gasto Manual</h1>
          </div>
          <ExpenseForm onSubmit={handleManualSubmit} onCancel={() => setMode("select")} />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-md mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Nuevo Gasto</h1>
        </div>

        <div className="space-y-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setMode("manual")}>
            <CardContent className="flex items-center gap-4 p-6">
              <FileText className="h-8 w-8 text-primary" />
              <div>
                <h3 className="font-semibold">Gasto Manual</h3>
                <p className="text-sm text-muted-foreground">Ingresa los datos manualmente</p>
              </div>
            </CardContent>
          </Card>

          <Card
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => router.push("/nuevo/ticket")}
          >
            <CardContent className="flex items-center gap-4 p-6">
              <Camera className="h-8 w-8 text-primary" />
              <div>
                <h3 className="font-semibold">Capturar Ticket</h3>
                <p className="text-sm text-muted-foreground">Toma una foto y extrae los datos automáticamente</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
