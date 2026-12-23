"use client"

/* Errores por campo de los formularios por pasos, igual que en el portal de clientes. */
import { createContext, useContext, useEffect, useState } from "react"

/** La clave es el `id` del campo y el valor, lo que se lee debajo. */
export type ErroresCampos = Record<string, string>

const Contexto = createContext<ErroresCampos>({})
export const ErroresDeCampos = Contexto.Provider

/** Si está vacío dice que es obligatorio; si no, qué corregir. */
export const pedir = (valor: string, mensaje: string) =>
  valor.trim() === "" ? `Campo obligatorio. ${mensaje}` : mensaje

/** Lo que marca la caja del campo, su control y el texto de debajo. */
export function useErrorCampo(id = "") {
  const mensaje = useContext(Contexto)[id]
  if (!mensaje) return { caja: {}, control: {}, texto: null }
  return {
    caja: { "data-campo-error": id },
    control: {
      "aria-invalid": true as const,
      "aria-describedby": `${id}-error`,
    },
    texto: (
      <p
        id={`${id}-error`}
        className="text-sm leading-snug font-medium text-destructive"
      >
        {mensaje}
      </p>
    ),
  }
}

/**
 * Marca los campos al pulsar «Continuar» y lleva a la persona al primero.
 * Cada marca se quita sola al corregir el campo.
 */
export function useMarcas(actuales: ErroresCampos) {
  const [marcados, setMarcados] = useState<string[]>([])
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!intento) return
    const caja = document.querySelector<HTMLElement>("[data-campo-error]")
    if (!caja) return
    const control =
      caja.querySelector<HTMLElement>("[aria-invalid=true]") ??
      caja.querySelector<HTMLElement>("input, button")
    control?.focus({ preventScroll: true })
    caja.scrollIntoView({ block: "center" })
  }, [intento])

  return {
    errores: Object.fromEntries(
      Object.entries(actuales).filter(([k]) => marcados.includes(k))
    ) as ErroresCampos,
    marcar(errores: ErroresCampos) {
      setMarcados(Object.keys(errores))
      setIntento((n) => n + 1)
    },
    limpiar: () => setMarcados([]),
  }
}

/** Resumen junto a los botones: cuántos campos faltan. */
export function AvisoErrores({ errores }: { errores: ErroresCampos }) {
  const n = Object.keys(errores).length
  if (!n) return null
  return (
    <p role="alert" className="font-semibold text-destructive">
      {n === 1
        ? "Revisa el campo marcado en rojo."
        : `Revisa los ${n} campos marcados en rojo.`}
    </p>
  )
}
