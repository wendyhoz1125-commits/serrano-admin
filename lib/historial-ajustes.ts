/* Quién cambió la configuración de publicaciones, y por qué. */
import { crearAlmacen } from "@/lib/almacen"
import type { Evento } from "@/lib/casos"

export type Ajuste =
  "sesiones" | "contrato" | "configuracion" | "asistente" | "sitio"

/* Movimientos de muestra, de lo más antiguo a lo más reciente. */
const muestra = (
  dias: number,
  quien: string,
  texto: string,
  campo: string,
  antes: string | undefined,
  despues: string,
  motivo?: string
): Evento => ({
  fecha: new Date(Date.now() - dias * 86_400_000).toISOString(),
  quien,
  texto,
  campo,
  antes,
  despues,
  motivo,
  ejemplo: true,
})

const SESIONES = "Cambió la configuración de las sesiones"
const CONTRATO = "Modificó el contrato general"

type Historial = Partial<Record<Ajuste, Evento[]>>

export const historialAjustes = crearAlmacen<Historial>(
  "serrano-admin:historial-ajustes",
  {
    sesiones: [
      muestra(
        20,
        "Laura Méndez",
        "Creó la configuración de las sesiones",
        "Fotógrafo encargado",
        undefined,
        "Iván Cruz"
      ),
      muestra(
        12,
        "Laura Méndez",
        SESIONES,
        "Días disponibles",
        "lunes, martes, miércoles, jueves, viernes",
        "lunes, martes, miércoles, jueves, viernes, sábado",
        "Varios propietarios solo pueden recibir los sábados."
      ),
      muestra(
        3,
        "Daniel Ruiz",
        SESIONES,
        "Horarios de sesión",
        "9:00 a. m., 11:00 a. m., 2:00 p. m.",
        "9:00 a. m., 11:00 a. m., 2:00 p. m., 4:00 p. m.",
        "Se abrió un turno para la tarde."
      ),
    ],
    contrato: [
      muestra(
        30,
        "Laura Méndez",
        "Creó el contrato general",
        "Versión",
        undefined,
        "Primera minuta"
      ),
      muestra(
        15,
        "Laura Méndez",
        CONTRATO,
        "Comisión",
        "4 %",
        "5 %",
        "Nueva tarifa aprobada por gerencia."
      ),
      muestra(
        4,
        "Paula Rey",
        CONTRATO,
        "Duración del contrato",
        "3 meses",
        "6 meses",
        "Tres meses no alcanzan para vender la mayoría de inmuebles."
      ),
    ],
    configuracion: [
      muestra(
        25,
        "Laura Méndez",
        "Cambió las comisiones",
        "Constructora, zona urbana",
        "3 %",
        "3,33 %",
        "Nueva tarifa aprobada por gerencia."
      ),
    ],
  }
)

/** Lo guardado antes de que existiera un ajuste no lo trae. */
export const ajustesDe = (todo: Historial, ajuste: Ajuste): Evento[] =>
  todo[ajuste] ?? []

/** Cada entrada es un campo que cambió: `[campo, ahora, antes]`. */
export function anotarAjuste(
  ajuste: Ajuste,
  quien: string,
  texto: string,
  campos: [campo: string, despues: string, antes: string][],
  motivo: string
) {
  const fecha = new Date().toISOString()
  const todo = historialAjustes.leer()
  return historialAjustes.guardar({
    ...todo,
    [ajuste]: [
      ...ajustesDe(todo, ajuste),
      ...campos.map(([campo, despues, antes]) => ({
        fecha,
        quien,
        texto,
        campo,
        antes,
        despues,
        motivo: motivo.trim(),
      })),
    ],
  })
}
