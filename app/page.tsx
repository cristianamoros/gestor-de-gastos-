"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Plus, History, Download, Settings } from "lucide-react"
import Link from "next/link"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-md mx-auto space-y-6">
        <header className="text-center py-6">
          <h1 className="text-3xl font-bold text-foreground">Gestor de Gastos</h1>
          <p className="text-muted-foreground mt-2">Controla tus finanzas fácilmente</p>
        </header>

        <div className="grid grid-cols-2 gap-4">
          <Link href="/nuevo">
            <Card className="h-32 cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="flex flex-col items-center justify-center h-full space-y-2">
                <Plus className="h-8 w-8 text-primary" />
                <span className="font-medium">Nuevo Gasto</span>
              </CardContent>
            </Card>
          </Link>

          <Link href="/historial">
            <Card className="h-32 cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="flex flex-col items-center justify-center h-full space-y-2">
                <History className="h-8 w-8 text-primary" />
                <span className="font-medium">Historial</span>
              </CardContent>
            </Card>
          </Link>

          <Link href="/exportar">
            <Card className="h-32 cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="flex flex-col items-center justify-center h-full space-y-2">
                <Download className="h-8 w-8 text-primary" />
                <span className="font-medium">Exportar</span>
              </CardContent>
            </Card>
          </Link>

          <Link href="/config">
            <Card className="h-32 cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="flex flex-col items-center justify-center h-full space-y-2">
                <Settings className="h-8 w-8 text-primary" />
                <span className="font-medium">Configuración</span>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  )
}
