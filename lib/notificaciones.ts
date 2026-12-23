"use client"

/* Lo que pasó con los casos y a quién se le avisa, según Configuración → Avisos.
   Sin servidor, los avisos salen del estado de cada caso; solo se guarda lo leído. */
import { crearAlmacen } from "@/lib/almacen"
import {
  abierta,
  alcanza,
  cambios,
  ETAPAS_OFERTA,
  ofertas,
  publicaciones,
  solicitudes,
  visitas,
  type Caso,
} from "@/lib/casos"
import {
  clientes,
  diasDesde,
  enDias,
  haceTexto,
  nombreCliente,
} from "@/lib/clientes"
import { configuracion, DESTINOS } from "@/lib/configuracion"
import {
  conversaciones,
  momentoDe,
  quedan,
  sinResponder,
  ultimo,
} from "@/lib/conversaciones"
import { inmuebles, pesos } from "@/lib/inmuebles"
import { sobreLaMesa, turno } from "@/lib/ofertas"
import { ADMINISTRADOR } from "@/lib/permisos"
import { EXCEPCIONES } from "@/lib/publicaciones"
import { useSesion } from "@/lib/session"
import { tareasDe } from "@/lib/tareas"

export const TEMAS = {
  publicaciones: "Publicaciones",
  ofertas: "Ofertas y cierres",
  solicitudes: "Créditos y seguros",
  visitas: "Agenda",
  conversaciones: "Conversaciones",
  clientes: "Clientes",
  inmuebles: "Inventario",
} as const
export type Tema = keyof typeof TEMAS

const VER: Record<Tema, [todo: string, propio: string]> = {
  publicaciones: ["ver-cualquier-publicacion", "ver-solo-sus-publicaciones"],
  ofertas: ["ver-cualquier-oferta", "ver-solo-sus-ofertas"],
  solicitudes: ["ver-cualquier-solicitud", "ver-solo-sus-solicitudes"],
  visitas: ["ver-cualquier-evento", "ver-solo-sus-eventos"],
  conversaciones: ["ver-cualquier-conversacion", "ver-solo-sus-conversaciones"],
  clientes: ["ver-cualquier-cliente", "ver-solo-sus-clientes"],
  inmuebles: ["ver-cualquier-inmueble", "ver-solo-sus-inmuebles"],
}

/** Los mismos nombres de Configuración → Avisos. */
const EVENTOS = {
  excepcion: "Una publicación queda con una excepción",
  oferta: "Un cliente hace una oferta",
  cierre: "Una oferta avanza en el cierre (promesa, pago, escrituras)",
  credito: "Llega una solicitud de crédito",
  seguro: "Llega una solicitud de seguro",
  visita: "Un cliente agenda o cambia una visita",
  mensaje: "Un cliente escribe un mensaje",
  plazo: "Una conversación pasa del plazo de respuesta",
  sinAsesor: "Un inmueble publicado no tiene asesor (cada día)",
  pago: "Falla el pago de un comprador",
  tarea: "Una tarea vence sin atenderse",
  liquidacion: "Una liquidación espera validación",
  desistir: "Una de las partes pide desistir",
}

export type Notificacion = {
  /** Cambia cuando pasa algo nuevo en el mismo caso: vuelve a salir sin leer. */
  id: string
  tema: Tema
  titulo: string
  detalle: string
  href: string
  /** ISO; falta si el caso no dice cuándo pasó. */
  fecha?: string
  cuando: string
}

type Aviso = Omit<Notificacion, "cuando"> & {
  evento: keyof typeof EVENTOS
  caso: Caso
  /** Cuándo pasó, si solo se sabe «hace 2 días». */
  hace?: string
}

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** «hoy», «mañana» o «el 27 de diciembre». */
const diaDe = (dia: number) =>
  ["hoy", "mañana"][dia] ??
  `el ${new Date(`${enDias(dia)}T00:00`).toLocaleDateString("es-CO", { day: "numeric", month: "long" })}`

/** Todo lo que hoy amerita un aviso, sin mirar a quién le llega. */
function avisosDeCasos(): Aviso[] {
  const lista: Aviso[] = []

  for (const p of publicaciones.leer())
    if (p.excepcion)
      lista.push({
        id: `excepcion-${p.id}-${p.excepcion.tipo}-${p.excepcion.detalle.length}`,
        evento: "excepcion",
        tema: "publicaciones",
        caso: p,
        titulo: "Una publicación quedó con una excepción",
        detalle: `${p.titulo}: ${EXCEPCIONES[p.excepcion.tipo].titulo.toLowerCase()}.`,
        href: `/publicaciones/revisar?id=${p.id}`,
        hace: p.cuando,
      })

  for (const c of cambios.leer())
    if (c.estado === "No pasó")
      lista.push({
        id: `cambio-${c.id}`,
        evento: "excepcion",
        tema: "publicaciones",
        caso: c,
        titulo: "Un cambio no pasó la validación",
        detalle: `${c.titulo}: ${c.resumen.toLowerCase()}.`,
        href: `/publicaciones/cambios?id=${c.id}`,
        hace: c.cuando,
      })

  for (const o of ofertas.leer()) {
    if (o.cierre) continue
    const comun = {
      tema: "ofertas" as const,
      caso: o,
      href: `/ofertas?id=${o.id}`,
      fecha: o.historial?.at(-1)?.fecha,
      hace: o.cuando,
    }
    if (o.desistimiento) {
      if (o.desistimiento.estado === "En revisión")
        lista.push({
          ...comun,
          id: `desistir-${o.id}`,
          evento: "desistir",
          titulo: `${o.desistimiento.de === "comprador" ? o.comprador : o.vendedor} pidió desistir`,
          detalle: `${o.inmueble}: «${o.desistimiento.motivo}»`,
        })
    } else if (o.etapa < 2) {
      if (o.espera) continue
      const contra = sobreLaMesa(o)
      lista.push({
        ...comun,
        id: `oferta-${o.id}-${o.contras?.length ?? 0}`,
        evento: "oferta",
        titulo: contra
          ? `${contra.de === "comprador" ? o.comprador : o.vendedor} hizo una contraoferta`
          : `${o.comprador} hizo una oferta`,
        detalle: `${pesos(contra?.valor ?? o.valor)} por ${o.inmueble}.`,
      })
    } else if (o.pagoFallido) {
      lista.push({
        ...comun,
        id: `pago-${o.id}-${o.pagoFallido.pago}-${o.pagoFallido.intentos}`,
        evento: "pago",
        titulo: `La pasarela rechazó un pago de ${o.comprador}`,
        detalle: `${o.inmueble}, ${o.pagoFallido.pago.toLowerCase()}: ${o.pagoFallido.motivo.toLowerCase()}.`,
      })
    } else if (o.liquidacion?.estado === "Por validar") {
      lista.push({
        ...comun,
        id: `liquidacion-${o.id}-${o.liquidacion.version}`,
        evento: "liquidacion",
        titulo: "Una liquidación espera validación",
        detalle: `Venta de ${o.inmueble}, de ${o.vendedor}.`,
      })
    } else {
      const paso = turno(o).texto
      lista.push({
        ...comun,
        id: `cierre-${o.id}-${o.etapa}-${paso}`,
        evento: "cierre",
        titulo: "Una oferta avanzó en el cierre",
        detalle: `${o.inmueble}, ${ETAPAS_OFERTA[o.etapa]}: ${paso.charAt(0).toLowerCase()}${paso.slice(1)}.`,
      })
    }
  }

  for (const s of solicitudes.leer())
    if (abierta(s) && s.etapa < 2)
      lista.push({
        id: `solicitud-${s.id}`,
        evento: s.clase,
        tema: "solicitudes",
        caso: s,
        titulo: `Llegó una solicitud de ${s.clase === "credito" ? "crédito" : "seguro"}`,
        detalle:
          s.clase === "credito"
            ? `${s.cliente} pide ${pesos(s.valor)} para ${s.inmueble}.`
            : `${s.cliente} pide un seguro de ${s.producto.toLowerCase()} para ${s.inmueble}.`,
        href: `/creditos-seguros?tipo=${s.clase}&id=${s.id}`,
        hace: s.cuando,
      })

  for (const v of visitas.leer())
    if (v.estado === "Por confirmar")
      lista.push({
        id: `visita-${v.id}-${v.hora}`,
        evento: "visita",
        tema: "visitas",
        caso: v,
        titulo: `${v.cliente} pidió una visita`,
        detalle: `${v.inmueble}, ${diaDe(v.dia)} a las ${v.hora} ${v.atiende ? `Responde ${v.atiende}.` : ""}`,
        href: "/agenda",
        hace: v.cuando,
      })

  for (const c of conversaciones.leer()) {
    if (!sinResponder(c)) continue
    const n = quedan(c) ?? 0
    const comun = {
      tema: "conversaciones" as const,
      caso: c,
      href: `/conversaciones?id=${c.id}`,
      fecha: ultimo(c)?.fecha,
    }
    lista.push({
      ...comun,
      id: `mensaje-${c.id}-${c.mensajes.filter((m) => m.de === "cliente").length}`,
      evento: "mensaje",
      titulo: `Mensaje nuevo de ${c.cliente}`,
      detalle:
        n > 0
          ? `${n === 1 ? "Queda 1 día hábil" : `Quedan ${n} días hábiles`} para responderle.`
          : "Ya pasó el plazo para responderle.",
    })
    if (n <= 0)
      lista.push({
        ...comun,
        id: `plazo-${c.id}-${c.mensajes.length}`,
        evento: "plazo",
        titulo: "Una conversación pasó del plazo de respuesta",
        detalle: `${c.cliente} sigue esperando: ${c.tema}.`,
      })
  }

  /* Se repite cada día mientras siga sin asesor. */
  const hoy = new Date().toLocaleDateString("sv-SE")
  for (const i of inmuebles.leer())
    if (i.sitio === "Publicado" && !i.asesor)
      lista.push({
        id: `sin-asesor-${i.id}-${hoy}`,
        evento: "sinAsesor",
        tema: "inmuebles",
        caso: i,
        titulo: "Un inmueble publicado no tiene asesor",
        detalle: `${i.titulo}. Asígnale uno para que reciba clientes.`,
        href: `/inmuebles/ficha?id=${i.id}`,
        fecha: new Date(`${hoy}T00:00`).toISOString(),
        hace: "Hoy",
      })

  for (const c of clientes.leer()) {
    const t = c.siguiente
    if (!t) continue
    const vence = new Date(`${t.fecha}T${t.hora}`)
    if (vence.getTime() < Date.now())
      lista.push({
        id: `tarea-${c.id}-${t.fecha}-${t.hora}`,
        evento: "tarea",
        tema: "clientes",
        caso: { id: c.id, asesor: c.asesor },
        titulo: "Una tarea venció sin atenderse",
        detalle: `${t.texto || t.tipo}, con ${nombreCliente(c)}.`,
        href: `/clientes/ficha?id=${c.id}`,
        fecha: vence.toISOString(),
      })
  }

  for (const t of tareasDe({
    publicaciones: publicaciones.leer(),
    cambios: cambios.leer(),
    ofertas: ofertas.leer(),
    solicitudes: solicitudes.leer(),
  }))
    if (t.vencida)
      lista.push({
        id: `vencida-${t.id}-${t.vence.slice(0, 10)}`,
        evento: "tarea",
        tema: t.modulo,
        caso: { id: t.id, asesor: t.asesor },
        titulo: "Una tarea venció sin atenderse",
        detalle: `${t.titulo}. Se reasigna sola a otro asesor.`,
        href: t.href,
        fecha: t.vence,
      })

  return lista
}

/** Lo leído por cada persona. */
const leidas = crearAlmacen<Record<string, string[]>>(
  "serrano-admin:notificaciones-leidas",
  {}
)

export function useNotificaciones() {
  const { usuario, puede } = useSesion()
  const deCadaUno = leidas.useValor()
  /* Vuelve a calcular cuando cambia cualquier caso o la configuración. */
  const { avisos } = configuracion.useValor()
  publicaciones.useValor()
  cambios.useValor()
  ofertas.useValor()
  solicitudes.useValor()
  visitas.useValor()
  conversaciones.useValor()
  clientes.useValor()
  inmuebles.useValor()

  const yo = usuario?.id
  const alcance = alcanza(yo, puede)
  const [asesor, excepciones, creditos, director, administradores] = DESTINOS
  const meToca: Record<string, (c: Caso) => boolean> = {
    [asesor]: (c) => c.asesor === yo,
    [excepciones]: alcance(
      "aprobar-o-devolver-cualquier-publicacion",
      "aprobar-o-devolver-solo-sus-publicaciones"
    ),
    [creditos]: alcance(
      "gestionar-cualquier-solicitud",
      "gestionar-solo-sus-solicitudes"
    ),
    [director]: () => !!usuario?.tipos.includes("Director"),
    [administradores]: () => !!usuario?.tipos.includes(ADMINISTRADOR),
  }

  const lista: Notificacion[] = !yo
    ? []
    : avisosDeCasos()
        .filter(({ evento, tema, caso }) => {
          const destino = avisos.find(
            (a) => a.evento === EVENTOS[evento]
          )?.destino
          return (
            alcance(...VER[tema])(caso) && !!destino && meToca[destino]?.(caso)
          )
        })
        .map(({ id, tema, titulo, detalle, href, fecha, hace }) => {
          const aprox = haceTexto(hace)
          return {
            id,
            tema,
            titulo,
            detalle,
            href,
            fecha: fecha ?? aprox,
            cuando:
              fecha && hace !== "Hoy"
                ? momentoDe(fecha)
                : aprox || hace === "Hoy"
                  ? mayuscula(hace!)
                  : "",
          }
        })
        .sort((a, b) => (b.fecha ?? "").localeCompare(a.fecha ?? ""))

  const vistas = new Set(yo ? deCadaUno[yo] : [])
  return {
    lista,
    sinLeer: lista.filter((n) => !vistas.has(n.id)),
    /** Se olvida lo que ya no está en la lista, para que no crezca sin fin. */
    marcar(ids: string[]) {
      if (!yo) return
      leidas.guardar({
        ...leidas.leer(),
        [yo]: lista
          .map((n) => n.id)
          .filter((id) => vistas.has(id) || ids.includes(id)),
      })
    },
  }
}

export const grupoDe = (n: Notificacion) => {
  const dias = n.fecha ? diasDesde(n.fecha) : 2
  return dias <= 0 ? "Hoy" : dias === 1 ? "Ayer" : "Antes"
}
