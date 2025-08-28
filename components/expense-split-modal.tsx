"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import type { TicketSplit } from "@/lib/types"

interface ExpenseSplitModalProps {
  totalAmount: number
  existingSplits?: TicketSplit[]
  onSave: (splits: Omit<TicketSplit, "id" | "gasto_id">[]) => void
  onClose: () => void
}

interface SplitParticipant {
  participante: string
  porcentaje: number
  monto: number
  es_mi_parte: boolean
  reembolsable: boolean
}

export function ExpenseSplitModal({ totalAmount, existingSplits = [], onSave, onClose }: ExpenseSplitModalProps) {
  const [participants, setParticipants] = React.useState<SplitParticipant[]>(() => {
    if (existingSplits.length > 0) {
      return existingSplits.map((split) => ({
        participante: split.participante,
        porcentaje: split.porcentaje,
        monto: split.monto,
        es_mi_parte: split.es_mi_parte,
        reembolsable: split.reembolsable,
      }))
    }
    return [
      {
        participante: "Yo",
        porcentaje: 100,
        monto: totalAmount,
        es_mi_parte: true,
        reembolsable: false,
      },
    ]
  })

  const [splitMode, setSplitMode] = React.useState<"percentage" | "amount">("percentage")

  const totalPercentage = participants.reduce((sum, p) => sum + p.porcentaje, 0)
  const totalMonto = participants.reduce((sum, p) => sum + p.monto, 0)
  const isValid = Math.abs(totalPercentage - 100) < 0.01 && Math.abs(totalMonto - totalAmount) < 0.01

  const addParticipant = () => {
    setParticipants((prev) => [
      ...prev,
      {
        participante: "",
        porcentaje: 0,
        monto: 0,
        es_mi_parte: false,
        reembolsable: false,
      },
    ])
  }

  const removeParticipant = (index: number) => {
    setParticipants((prev) => prev.filter((_, i) => i !== index))
  }

  const updateParticipant = (index: number, field: keyof SplitParticipant, value: any) => {
    setParticipants((prev) =>
      prev.map((participant, i) => {
        if (i !== index) return participant

        const updated = { ...participant, [field]: value }

        // Auto-calculate based on split mode
        if (field === "porcentaje" && splitMode === "percentage") {
          updated.monto = (totalAmount * updated.porcentaje) / 100
        } else if (field === "monto" && splitMode === "amount") {
          updated.porcentaje = (updated.monto / totalAmount) * 100
        }

        return updated
      }),
    )
  }

  const distributeEvenly = () => {
    const evenPercentage = 100 / participants.length
    const evenAmount = totalAmount / participants.length

    setParticipants((prev) =>
      prev.map((participant) => ({
        ...participant,
        porcentaje: evenPercentage,
        monto: evenAmount,
      })),
    )
  }

  const handleSave = () => {
    if (!isValid) return

    const splits = participants.map((participant) => ({
      participante: participant.participante,
      porcentaje: participant.porcentaje,
      monto: participant.monto,
      es_mi_parte: participant.es_mi_parte,
      reembolsable: participant.reembolsable,
    }))

    onSave(splits)
  }

  return (
    <Card className="w-full max-w-lg mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Dividir Gasto
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </CardTitle>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Total: ${totalAmount.toFixed(2)}</span>
          <Badge variant={isValid ? "default" : "destructive"}>{isValid ? "Válido" : "Revisar totales"}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <input
              type="radio"
              id="percentage"
              checked={splitMode === "percentage"}
              onChange={() => setSplitMode("percentage")}
            />
            <Label htmlFor="percentage">Por porcentaje</Label>
          </div>
          <div className="flex items-center gap-2">
            <input type="radio" id="amount" checked={splitMode === "amount"} onChange={() => setSplitMode("amount")} />
            <Label htmlFor="amount">Por monto</Label>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={distributeEvenly}>
            Dividir igual
          </Button>
        </div>

        <div className="space-y-3">
          {participants.map((participant, index) => (
            <div key={index} className="p-3 border rounded-lg space-y-3">
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Nombre del participante"
                  value={participant.participante}
                  onChange={(e) => updateParticipant(index, "participante", e.target.value)}
                  className="flex-1"
                />
                {participants.length > 1 && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeParticipant(index)}>
                    ✕
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Porcentaje</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={participant.porcentaje.toFixed(2)}
                    onChange={(e) => updateParticipant(index, "porcentaje", Number.parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Monto</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={participant.monto.toFixed(2)}
                    onChange={(e) => updateParticipant(index, "monto", Number.parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`mi-parte-${index}`}
                    checked={participant.es_mi_parte}
                    onCheckedChange={(checked) => updateParticipant(index, "es_mi_parte", checked)}
                  />
                  <Label htmlFor={`mi-parte-${index}`} className="text-sm">
                    Es mi parte
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`reembolsable-${index}`}
                    checked={participant.reembolsable}
                    onCheckedChange={(checked) => updateParticipant(index, "reembolsable", checked)}
                  />
                  <Label htmlFor={`reembolsable-${index}`} className="text-sm">
                    Reembolsable
                  </Label>
                </div>
              </div>
            </div>
          ))}
        </div>

        <Button type="button" variant="outline" onClick={addParticipant} className="w-full bg-transparent">
          + Agregar Participante
        </Button>

        <div className="flex items-center justify-between text-sm">
          <span>
            Total: {totalPercentage.toFixed(1)}% | ${totalMonto.toFixed(2)}
          </span>
          <span className={isValid ? "text-green-600" : "text-red-600"}>{isValid ? "✓ Válido" : "⚠ Revisar"}</span>
        </div>

        <div className="flex gap-2 pt-4">
          <Button onClick={handleSave} disabled={!isValid} className="flex-1">
            Guardar División
          </Button>
          <Button type="button" variant="outline" onClick={onClose} className="flex-1 bg-transparent">
            Cancelar
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
