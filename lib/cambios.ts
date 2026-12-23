/* Lo que el propietario cambia en algo publicado se valida y se aplica solo.
   El equipo decide únicamente lo que no pasa. */
import {
  cambios,
  reemplazar,
  type CambioPropietario,
  type Evento,
} from "@/lib/casos"
import { haceTexto } from "@/lib/clientes"
import { guardarInmueble, inmuebles } from "@/lib/inmuebles"

const APLICO = "Aplicó el cambio"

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
    texto: APLICO,
    motivo,
  })
}

/** Lo que cambió el propietario y lo que decidió el equipo, para la
    trazabilidad del inmueble. */
export const eventosDeCambios = (
  lista: CambioPropietario[],
  inmueble: string
): Evento[] =>
  lista
    .filter((c) => c.inmueble === inmueble)
    .flatMap((c) => {
      const base = {
        fecha: haceTexto(c.cuando) ?? new Date().toISOString(),
        quien: c.cliente,
        texto: c.problema
          ? "Pidió un cambio que no pasó la validación"
          : "Cambió su publicación",
        motivo: c.mensaje,
      }
      return [
        ...c.campos.map(({ campo, antes, despues }) => ({
          ...base,
          campo,
          antes,
          despues,
        })),
        /* Al aplicarlo, el inmueble ya anota los datos nuevos. */
        ...(c.historial ?? []).filter((h) => !c.aplica || h.texto !== APLICO),
      ]
    })
