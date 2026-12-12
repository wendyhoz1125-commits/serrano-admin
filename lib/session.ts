"use client"

/* Sesión de demostración: guarda en este navegador quién entró.
   No valida contraseñas reales; eso lo hará el servidor. */
import { useSyncExternalStore } from "react"

import { puede, tipos } from "@/lib/permisos"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const CLAVE = "serrano-admin:sesion"
const EVENTO = `${CLAVE}:cambio`

function leer() {
  try {
    return localStorage.getItem(CLAVE) ?? sessionStorage.getItem(CLAVE)
  } catch {
    return null
  }
}

function avisar() {
  window.dispatchEvent(new Event(EVENTO))
}

function suscribir(cb: () => void) {
  window.addEventListener("storage", cb)
  window.addEventListener(EVENTO, cb)
  return () => {
    window.removeEventListener("storage", cb)
    window.removeEventListener(EVENTO, cb)
  }
}

export function iniciarSesion(id: string, mantener: boolean) {
  cerrarSesion()
  try {
    ;(mantener ? localStorage : sessionStorage).setItem(CLAVE, id)
  } catch {}
  avisar()
}

export function cerrarSesion() {
  try {
    localStorage.removeItem(CLAVE)
    sessionStorage.removeItem(CLAVE)
  } catch {}
  avisar()
}

/** Persona con sesión abierta (o `null`) y comprobación de permisos. */
export function useSesion() {
  const id = useSyncExternalStore(suscribir, leer, () => null)
  const lista = usuarios.useValor()
  const listaTipos = tipos.useValor()
  const usuario =
    lista.find((u) => u.id === id && u.estado === "Activo") ?? null
  return {
    usuario,
    puede: (permiso: string) => puede(usuario, listaTipos, permiso),
  }
}

/** Quién tiene la sesión abierta, para anotar sus cambios. */
export function nombreDeSesion() {
  const u = usuarios.leer().find((x) => x.id === leer())
  return u ? nombreCompleto(u) : "Equipo Serrano"
}
