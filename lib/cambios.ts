/* Lo que el propietario cambia en algo publicado se valida y se aplica solo.
   El equipo decide únicamente lo que no pasa. */
import {
  cambios,
  reemplazar,
  type CambioPropietario,
  type Evento,
} from "@/lib/casos"
import { guardarInmueble, inmuebles } from "@/lib/inmuebles"

export const insigniaCambio: Record<
  CambioPropietario["estado"],
  "destructive" | "info" | "success" | "secondary"
> = {
  "No pasó": "destructive",
  "Espera soporte": "info",
  Aplicado: "success",
  "Sin aplicar": "secondary",
}

export function guardarCambio(
  c: CambioPropietario,
  cambio: Partial<CambioPropietario>,
  quien: string,
  dato: Omit<Evento, "fecha" | "quien">
) {
  return reemplazar(cambios, {
    ...c,
    ...cambio,
    historial: [
      ...(c.historial ?? []),
      { ...dato, fecha: new Date().toISOString(), quien },
    ],
  })
}

/** Pasa los datos nuevos al inmueble; `false` si no se pudo guardar. */
export function aplicarCambio(
  c: CambioPropietario,
  quien: string,
  motivo: string
) {
  const ficha = inmuebles.leer().find((i) => i.id === c.inmueble)
  if (
    ficha &&
    c.aplica &&
    !guardarInmueble(
      { ...ficha, ...c.aplica },
      `Cambio del propietario. ${motivo}`
    )
  )
    return false
  return guardarCambio(c, { estado: "Aplicado" }, quien, {
    texto: "Aplicó el cambio",
    motivo,
  })
}
