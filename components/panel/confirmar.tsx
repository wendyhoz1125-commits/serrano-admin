"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"

/** Botón que pide confirmación antes de ejecutar la acción. */
export function Confirmar({
  boton,
  variant = "default",
  titulo,
  detalle,
  onConfirmar,
}: {
  boton: string
  variant?: "default" | "outline" | "destructive"
  titulo: string
  detalle: string
  onConfirmar: () => void
}) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <Button variant={variant} onClick={() => setAbierto(true)}>
        {boton}
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent title={titulo} description={detalle}>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button
              variant={variant === "destructive" ? "destructive" : "default"}
              onClick={() => {
                setAbierto(false)
                onConfirmar()
              }}
            >
              {boton}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
