"use client"

import { useSyncExternalStore } from "react"

/* Datos de demostración guardados en este navegador.
   Se reemplaza por la API real cuando exista el servidor. */
export function crearAlmacen<T>(clave: string, inicial: T) {
  const EVENTO = `${clave}:cambio`
  let crudo: string | null = null
  let valor: T = inicial

  function leer(): T {
    try {
      const actual = localStorage.getItem(clave)
      if (actual === null) return inicial
      if (actual !== crudo) {
        valor = JSON.parse(actual) as T
        crudo = actual
      }
      return valor
    } catch {
      return inicial
    }
  }

  /** `false` si el navegador no dejó guardar (p. ej. sin espacio). */
  function guardar(nuevo: T) {
    let guardado = true
    try {
      localStorage.setItem(clave, JSON.stringify(nuevo))
    } catch {
      guardado = false
    }
    window.dispatchEvent(new Event(EVENTO))
    return guardado
  }

  function suscribir(cb: () => void) {
    window.addEventListener("storage", cb)
    window.addEventListener(EVENTO, cb)
    return () => {
      window.removeEventListener("storage", cb)
      window.removeEventListener(EVENTO, cb)
    }
  }

  function useValor() {
    return useSyncExternalStore(suscribir, leer, () => inicial)
  }

  return { leer, guardar, useValor }
}

/** `false` mientras se dibuja en el servidor: evita parpadeos antes de leer el navegador. */
export function useEnNavegador() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
}
