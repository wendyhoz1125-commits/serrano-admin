"use client"

/* Mensaje de confirmación que se muestra en la pantalla a la que se llega. */
import { useEffect, useState } from "react"

let pendiente = ""

export function dejarAviso(texto: string) {
  pendiente = texto
}

export function useAviso() {
  const [aviso, setAviso] = useState(() => pendiente)
  useEffect(() => {
    pendiente = ""
  }, [])
  return [aviso, setAviso] as const
}
