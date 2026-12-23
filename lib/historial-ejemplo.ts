/* Historial de muestra para las publicaciones de ejemplo, según su estado. Con
   un servidor real, cada movimiento llega ya anotado y esto se borra. */
import type { Evento, Publicacion } from "@/lib/casos"
import { horaCorta } from "@/lib/sesiones"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const PLATAFORMA = "Validación automática"

function historialEjemplo(p: Publicacion): Evento[] {
  const persona = (id: string) => {
    const u = usuarios.leer().find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const eventos: Evento[] = []
  /* `parte` va de 0 (cuando llegó) a 1 (ahora). */
  const anotar = (parte: number, quien: string, resto: Partial<Evento>) =>
    eventos.push({
      fecha: new Date(
        Date.now() - p.horas * 3_600_000 * (1 - parte)
      ).toISOString(),
      quien,
      texto: "Cambió el estado",
      ejemplo: true,
      ...resto,
    })
  const pasar = (
    parte: number,
    quien: string,
    antes: string,
    despues: string
  ) => anotar(parte, quien, { campo: "Estado", antes, despues })

  if (p.asesor)
    anotar(0.02, PLATAFORMA, {
      texto: "Asignó el asesor",
      campo: "Asesor",
      despues: persona(p.asesor),
    })
  for (const [que, resultado] of p.excepcion?.detalle ?? [])
    anotar(0.1, PLATAFORMA, {
      texto: "Rechazó un intento",
      campo: que,
      despues: resultado,
    })
  if (p.estado === "Validación") return eventos
  if (p.estado === "Ajustes" || p.estado === "Rechazado") {
    anotar(0.15, PLATAFORMA, {
      campo: "Estado",
      antes: "Validación",
      despues: p.estado,
      motivo: p.mensaje,
    })
    return eventos
  }
  pasar(0.15, PLATAFORMA, "Validación", "Contrato")
  if (p.estado === "Contrato") return eventos

  anotar(0.3, p.cliente, {
    texto: "Firmó el contrato",
    campo: "Contrato firmado",
    despues: `Firmado por ${p.cliente} en la plataforma`,
  })
  pasar(0.3, PLATAFORMA, "Contrato", "Publicado")
  if (p.inmueble)
    anotar(0.3, PLATAFORMA, {
      texto: "Entró al inventario",
      campo: "Código",
      despues: p.inmueble,
    })
  if (p.sesion)
    anotar(0.6, persona(p.asesor), {
      texto: "Agendó las fotos",
      campo: "Cita",
      despues: `${new Date(`${p.sesion.fecha}T00:00`).toLocaleDateString("es-CO", { dateStyle: "long" })}, ${horaCorta(p.sesion.hora)}, con ${persona(p.sesion.fotografo)}`,
    })
  return eventos
}

/** Lo anotado; si todavía no hay nada, el recorrido de muestra. */
export const historialDe = (p: Publicacion): Evento[] =>
  p.historial ?? historialEjemplo(p)
