/* Cuándo se hacen las sesiones de fotos y quién las toma. */
import { crearAlmacen } from "@/lib/almacen"

/** En el orden en que se muestran; el número es el de `Date.getDay()`. */
export const DIAS = [
  [1, "Lunes"],
  [2, "Martes"],
  [3, "Miércoles"],
  [4, "Jueves"],
  [5, "Viernes"],
  [6, "Sábado"],
  [0, "Domingo"],
] as const

export type ConfigSesiones = {
  dias: number[]
  /** «HH:MM», ordenadas. */
  horas: string[]
  fotografo: string
}

export const configSesiones = crearAlmacen<ConfigSesiones>(
  "serrano-admin:sesiones",
  {
    dias: [1, 2, 3, 4, 5, 6],
    horas: ["09:00", "11:00", "14:00", "16:00"],
    fotografo: "ic",
  }
)

export const horaCorta = (hora: string) =>
  new Date(`2000-01-01T${hora}`).toLocaleTimeString("es-CO", {
    hour: "numeric",
    minute: "2-digit",
  })

export const atiende = (config: ConfigSesiones, fecha: string) =>
  config.dias.includes(new Date(`${fecha}T00:00`).getDay())

export const nombresDias = (dias: number[]) =>
  DIAS.filter(([n]) => dias.includes(n))
    .map(([, nombre]) => nombre.toLowerCase())
    .join(", ")
