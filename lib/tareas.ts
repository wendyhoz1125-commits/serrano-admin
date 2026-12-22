"use client"

/* Mis tareas: todo lo que espera al equipo, con su plazo. Sale del estado de
   cada caso; aquí no se guarda nada aparte. */
import { guardarCambio } from "@/lib/cambios"
import {
  type CambioPropietario,
  type Evento,
  type Oferta,
  type Publicacion,
  type Solicitud,
  type Visita,
} from "@/lib/casos"
import { haceTexto } from "@/lib/clientes"
import { configuracion } from "@/lib/configuracion"
import { masHabiles } from "@/lib/festivos"
import { useResumen } from "@/lib/inicio"
import { asesoresDe } from "@/lib/inmuebles"
import { condicionesDe, guardarOferta, turno } from "@/lib/ofertas"
import { EXCEPCIONES } from "@/lib/publicaciones"
import {
  guardarSolicitud,
  nombreSolicitud,
  turnoSolicitud,
} from "@/lib/solicitudes"
import { guardarPublicacion } from "@/lib/trazabilidad"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { pasarAlAsesor } from "@/lib/visitas"

export const MODULOS = {
  publicaciones: "Publicaciones",
  ofertas: "Ofertas y cierres",
  solicitudes: "Créditos y seguros",
  visitas: "Visitas",
} as const
export type Modulo = keyof typeof MODULOS

export type Tarea = {
  id: string
  modulo: Modulo
  titulo: string
  detalle: string
  accion: string
  href: string
  asesor: string
  /** Hasta cuándo se puede atender, en ISO. */
  vence: string
  vencida: boolean
  /** Lo que hace la plataforma cuando nadie la atendió. */
  pasar: (asesor: string) => unknown
}

const PLATAFORMA = "Plataforma"
const VENCIDA = "La tarea se venció sin atenderse."
const DIA = 86_400_000

type Casos = {
  publicaciones?: Publicacion[] | null
  cambios?: CambioPropietario[] | null
  ofertas?: Oferta[] | null
  solicitudes?: Solicitud[] | null
  visitas?: Visita[] | null
}

/** Desde cuándo espera: su último movimiento o el «hace 2 días» del ejemplo. */
const desde = (historial: Evento[] | undefined, cuando?: string) =>
  historial?.at(-1)?.fecha ?? haceTexto(cuando) ?? new Date().toISOString()

export function tareasDe(casos: Casos): Tarea[] {
  const lista: Tarea[] = []
  const { plazos } = configuracion.leer()
  const persona = (id: string) => {
    const u = usuarios.leer().find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const agregar = (
    t: Omit<Tarea, "vence" | "vencida">,
    inicio: string,
    dias = plazos.asesor[0]
  ) => {
    const vence = masHabiles(inicio, dias)
    lista.push({
      ...t,
      vence: vence.toISOString(),
      vencida: vence.getTime() < Date.now(),
    })
  }

  for (const p of casos.publicaciones ?? [])
    if (p.excepcion)
      agregar(
        {
          id: p.id,
          modulo: "publicaciones",
          titulo: `${EXCEPCIONES[p.excepcion.tipo].titulo} · ${p.titulo}`,
          detalle: `Enviada por ${p.cliente}`,
          accion: "Resolver",
          href: `/publicaciones/revisar?id=${p.id}`,
          asesor: p.asesor,
          pasar: (asesor) =>
            guardarPublicacion({ ...p, asesor }, PLATAFORMA, {
              motivo: VENCIDA,
            }),
        },
        /* Una nota interna no corre el plazo. */
        desde(
          p.historial?.filter(
            (h) => !h.ejemplo && ["Estado", "Asesor"].includes(h.campo ?? "")
          ),
          p.cuando
        )
      )

  for (const c of casos.cambios ?? [])
    if (c.estado === "No pasó")
      agregar(
        {
          id: c.id,
          modulo: "publicaciones",
          titulo: `Cambio sin validar · ${c.titulo}`,
          detalle: `${c.cliente}: ${c.resumen.toLowerCase()}`,
          accion: "Resolver",
          href: `/publicaciones/cambios?id=${c.id}`,
          asesor: c.asesor,
          pasar: (asesor) =>
            guardarCambio(c, { asesor }, PLATAFORMA, {
              texto: `Pasó a ${persona(asesor)}`,
              motivo: VENCIDA,
            }),
        },
        desde(c.historial, c.cuando)
      )

  for (const o of casos.ofertas ?? []) {
    const { serrano, texto } = turno(o)
    const inicio = desde(o.historial, o.pasoDesde ?? o.cuando)
    const tarea = {
      id: o.id,
      modulo: "ofertas" as const,
      href: `/ofertas?id=${o.id}`,
      asesor: o.asesor,
      pasar: (asesor: string) =>
        guardarOferta(o, { asesor }, PLATAFORMA, {
          accion: "Cambió el asesor",
          campo: "Asesor",
          antes: persona(o.asesor),
          despues: persona(asesor),
          motivo: VENCIDA,
        }),
    }
    if (serrano)
      agregar(
        {
          ...tarea,
          titulo: `${o.pagoFallido ? "Pago rechazado" : texto} · ${o.inmueble}`,
          detalle: o.pagoFallido
            ? `${o.comprador}, ${o.pagoFallido.pago.toLowerCase()}: ${o.pagoFallido.motivo.toLowerCase()}`
            : `Compra de ${o.comprador}`,
          accion: "Atender",
        },
        inicio
      )
    else if (!o.cierre && !o.espera && o.etapa === 2 && !o.pagoFallido) {
      /* No es del equipo, pero conviene recordarlo antes de que se caiga. */
      const [n] = condicionesDe(o).plazos.apartado
      const falta = masHabiles(inicio, n).getTime() - Date.now()
      if (falta > 0 && falta < 2 * DIA)
        agregar(
          {
            ...tarea,
            titulo: `Apartado por vencer · ${o.inmueble}`,
            detalle: `Falta el pago de ${o.comprador}`,
            accion: "Avisar",
          },
          inicio,
          n
        )
    }
  }

  for (const s of casos.solicitudes ?? []) {
    const { serrano, texto } = turnoSolicitud(s)
    if (serrano)
      agregar(
        {
          id: s.id,
          modulo: "solicitudes",
          titulo: `${texto} · ${nombreSolicitud(s)}`,
          detalle: `${s.cliente}, ${s.inmueble}`,
          accion: "Atender",
          href: `/creditos-seguros?tipo=${s.clase}&id=${s.id}`,
          asesor: s.asesor,
          pasar: (asesor) =>
            guardarSolicitud(s, { asesor }, PLATAFORMA, {
              accion: "Cambió el asesor",
              campo: "Asesor",
              antes: persona(s.asesor),
              despues: persona(asesor),
              motivo: VENCIDA,
            }),
        },
        desde(s.historial, s.cuando)
      )
  }

  for (const v of casos.visitas ?? [])
    if (v.estado === "Por confirmar" && v.atiende)
      agregar(
        {
          id: v.id,
          modulo: "visitas",
          titulo: `Visita sin respuesta de ${v.atiende} · ${v.inmueble}`,
          detalle: `La pidió ${v.cliente} para las ${v.hora}`,
          accion: "Registrar",
          href: "/agenda",
          asesor: v.asesor,
          /* El propietario no respondió: la atiende el asesor. */
          pasar: () => pasarAlAsesor(v),
        },
        desde(undefined, v.cuando),
        plazos.visita[0]
      )

  return lista
}

/** «Venció ayer», «Vence hoy», «Vence en 2 días». */
export function textoPlazo(t: Tarea) {
  const dia = (d: Date) => new Date(d).setHours(0, 0, 0, 0)
  const n = Math.round((dia(new Date(t.vence)) - dia(new Date())) / DIA)
  if (t.vencida)
    return n === 0
      ? "Venció hoy"
      : n === -1
        ? "Venció ayer"
        : `Venció hace ${-n} días`
  return n === 0 ? "Vence hoy" : n === 1 ? "Vence mañana" : `Vence en ${n} días`
}

export function useTareas() {
  configuracion.useValor()
  const r = useResumen()
  const lista = tareasDe(r)
  const ve: Record<Modulo, boolean> = {
    publicaciones: !!r.publicaciones,
    ofertas: !!r.ofertas,
    solicitudes: !!r.solicitudes,
    visitas: !!r.visitas,
  }
  return {
    lista,
    modulos: (Object.keys(MODULOS) as Modulo[]).filter((m) => ve[m]),
    delEquipo: r.delEquipo,
  }
}

/** Pasa las vencidas a la otra persona con menos tareas. */
export function reasignarVencidas(lista: Tarea[]) {
  const equipo = asesoresDe(usuarios.leer()).filter((u) =>
    u.tipos.includes("Asesor")
  )
  const carga = new Map(
    equipo.map((u) => [u.id, lista.filter((t) => t.asesor === u.id).length])
  )
  const vencidas = lista.filter((t) => t.vencida)
  for (const t of vencidas) {
    const [nuevo] = equipo
      .filter((u) => u.id !== t.asesor)
      .sort((a, b) => carga.get(a.id)! - carga.get(b.id)!)
    if (!nuevo) continue
    carga.set(nuevo.id, carga.get(nuevo.id)! + 1)
    t.pasar(nuevo.id)
  }
  return vencidas.length
}
