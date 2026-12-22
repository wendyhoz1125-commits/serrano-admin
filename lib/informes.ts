/* Las cifras de los informes: salen de clientes, inmuebles, ofertas, visitas y
   mensajes. Con servidor, las calcula la API. */
import { fechaDe, sumarDias } from "@/lib/asistencia"
import type { Caso, Evento, Oferta, Publicacion, Visita } from "@/lib/casos"
import {
  abierto,
  ETAPAS_CLIENTE,
  haceTexto,
  olvidado,
  type Cliente,
} from "@/lib/clientes"
import type { Conversacion } from "@/lib/conversaciones"
import { historialDeFicha } from "@/lib/historial-fichas"
import { estaPublicado, noSeVe, type Inmueble } from "@/lib/inmuebles"
import { unidades, type Proyecto } from "@/lib/proyectos"
import { nombreCompleto, type Usuario } from "@/lib/usuarios"

/* ---------- Periodo ---------- */

export const PERIODOS = {
  "30": "Últimos 30 días",
  mes: "Este mes",
  "90": "Últimos 90 días",
  anio: "Este año",
  fechas: "Elegir fechas",
}
export type ClavePeriodo = keyof typeof PERIODOS

/** Días de calendario, «AAAA-MM-DD», con los dos extremos incluidos. */
export type Rango = { desde: string; hasta: string }

export function rangoDe(clave: ClavePeriodo, fechas: Rango): Rango {
  const hasta = fechaDe(new Date())
  if (clave === "fechas") return fechas
  if (clave === "mes") return { desde: `${hasta.slice(0, 7)}-01`, hasta }
  if (clave === "anio") return { desde: `${hasta.slice(0, 4)}-01-01`, hasta }
  return { desde: sumarDias(hasta, 1 - Number(clave)), hasta }
}

export const errorDeFechas = ({ desde, hasta }: Rango) =>
  !desde || !hasta
    ? "Elige la fecha inicial y la final."
    : desde > hasta
      ? "La fecha inicial no puede ser posterior a la final."
      : ""

export const diasDe = ({ desde, hasta }: Rango) =>
  Math.round(
    (new Date(`${hasta}T12:00`).getTime() -
      new Date(`${desde}T12:00`).getTime()) /
      86_400_000
  ) + 1

/** El mismo número de días, justo antes. */
const anterior = (r: Rango): Rango => ({
  desde: sumarDias(r.desde, -diasDe(r)),
  hasta: sumarDias(r.desde, -1),
})

const fechaCorta = (dia: string) =>
  new Date(`${dia}T12:00`)
    .toLocaleDateString("es-CO", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    .replaceAll(" de ", " ")

/** «en los últimos 30 días», para completar una frase. */
export function enPeriodo(clave: ClavePeriodo, r: Rango) {
  if (clave !== "fechas")
    return clave === "mes" || clave === "anio"
      ? PERIODOS[clave].toLowerCase()
      : `en los ${PERIODOS[clave].toLowerCase()}`
  return `del ${fechaCorta(r.desde)} al ${fechaCorta(r.hasta)}`
}

const dentro = (r: Rango) => (iso?: string) => {
  if (!iso) return false
  const dia = fechaDe(new Date(iso))
  return dia >= r.desde && dia <= r.hasta
}

/** Cuántas fechas caen en el periodo y cómo va frente al anterior. */
function comparar(fechas: (string | undefined)[], r: Rango) {
  const total = fechas.filter(dentro(r)).length
  const cambio = total - fechas.filter(dentro(anterior(r))).length
  const dias = diasDe(r)
  const antes = dias === 1 ? "el día anterior" : `los ${dias} días anteriores`
  return {
    total,
    nota: cambio
      ? `${Math.abs(cambio)} ${cambio > 0 ? "más" : "menos"} que en ${antes}`
      : `Igual que en ${antes}`,
  }
}

/* ---------- Datos ---------- */

export type Datos = {
  clientes: Cliente[]
  inmuebles: Inmueble[]
  proyectos: Proyecto[]
  ofertas: Oferta[]
  visitas: Visita[]
  publicaciones: Publicacion[]
  conversaciones: Conversacion[]
  fichas: Record<string, Evento[]>
  equipo: Usuario[]
}

const porcentaje = (parte: number, total: number) =>
  `${total ? Math.round((parte / total) * 100) : 0} %`

export const enMillones = (n: number) =>
  `$ ${Math.round(n / 1e6).toLocaleString("es-CO")} M`

const media = (valores: number[]) =>
  valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : 0

/** Agrupa y ordena del grupo más grande al más pequeño. */
function grupos<T>(lista: T[], de: (x: T) => string) {
  const por = new Map<string, T[]>()
  for (const x of lista) por.set(de(x), [...(por.get(de(x)) ?? []), x])
  return [...por].sort((a, b) => b[1].length - a[1].length)
}

/** Cuándo se convirtió; falta si nunca lo hizo. */
const conversion = (c: Cliente) =>
  c.historial.findLast((e) => e.despues === "Convertido")?.fecha ??
  (c.etapa === "Convertido" ? c.enEtapa : undefined)

const enVenta = (i: Inmueble) => !noSeVe(i.disponibilidad)

/* ---------- Comercial ---------- */

/** Con `solo`, únicamente lo que lleva esa persona. */
export function informeComercial(d: Datos, r: Rango, solo?: Usuario) {
  const mio = (c: Caso) => !solo || c.asesor === solo.id
  const clientes = d.clientes.filter(mio)
  const equipo = solo ? [solo] : d.equipo
  const abiertos = clientes.filter(abierto)
  const sinContacto = abiertos.filter(olvidado).length
  const llegaron = clientes.filter((c) => dentro(r)(c.llego))
  /* Las notas internas no son un contacto con el cliente. */
  const gestiones = d.clientes
    .flatMap((c) => c.gestiones)
    .filter(
      (g) =>
        g.tipo !== "Nota interna" &&
        dentro(r)(g.fecha) &&
        (!solo || g.quien === nombreCompleto(solo))
    )
  const hoy = fechaDe(new Date())
  const semana = sumarDias(hoy, 6)
  const citas = d.visitas.filter((v) =>
    v.fecha ? v.fecha >= hoy && v.fecha <= semana : v.dia >= 0 && v.dia < 7
  )

  const carga = (suyo: (c: Caso) => boolean, gestiones: number) => ({
    inmuebles: d.inmuebles.filter((i) => enVenta(i) && mio(i) && suyo(i))
      .length,
    clientes: abiertos.filter(suyo).length,
    citas: citas.filter((v) => mio(v) && suyo(v)).length,
    gestiones,
  })
  const ids = new Set(equipo.map((u) => u.id))
  const sinAsesor = carga((c) => !ids.has(c.asesor), 0)

  return {
    nuevos: comparar(
      clientes.map((c) => c.llego),
      r
    ),
    convertidos: comparar(clientes.map(conversion), r),
    abiertos: abiertos.length,
    sinContacto,
    sinContactoDe: porcentaje(sinContacto, abiertos.length),
    etapas: ETAPAS_CLIENTE.map((etapa) => ({
      etapa,
      total: clientes.filter((c) => c.etapa === etapa).length,
    })),
    origenes: grupos(llegaron, (c) => c.origen).map(([origen, suyos]) => {
      const convertidos = suyos.filter((c) => c.etapa === "Convertido").length
      return {
        origen,
        total: suyos.length,
        convertidos,
        perdidos: suyos.filter((c) => c.etapa === "Perdido").length,
        conversion: porcentaje(convertidos, suyos.length),
      }
    }),
    asesores: equipo.map((usuario) => ({
      usuario,
      ...carga(
        (c) => c.asesor === usuario.id,
        gestiones.filter((g) => g.quien === nombreCompleto(usuario)).length
      ),
    })),
    /** Lo que quedó sin una persona activa que lo atienda. */
    sinAsesor:
      sinAsesor.inmuebles + sinAsesor.clientes + sinAsesor.citas
        ? sinAsesor
        : undefined,
    vacio: !llegaron.length && !gestiones.length,
  }
}

/* ---------- Inventario ---------- */

/** Desde cuándo está en el sitio web. */
function publicadoDesde(i: Inmueble, d: Datos) {
  const historial = historialDeFicha(i, d.fichas)
  const salio = historial.findLast(
    (e) => e.campo === "En el sitio web" && e.despues === "Publicado"
  )
  const creado = historial[0]
  return (
    salio?.fecha ??
    (creado && !creado.ejemplo ? creado.fecha : undefined) ??
    haceTexto(d.publicaciones.find((p) => p.inmueble === i.id)?.cuando) ??
    creado?.fecha
  )
}

export function informeInventario(d: Datos, r: Rango, solo?: Usuario) {
  const todos = d.inmuebles.filter(
    (i) => enVenta(i) && (!solo || i.asesor === solo.id)
  )
  const publicados = todos.filter((i) => estaPublicado(i.sitio))
  const valor = publicados.reduce((n, i) => n + (i.precioVenta ?? 0), 0)

  /* Cuenta el interés de clientes de cualquier asesor. */
  const conInteres = new Set([
    ...d.ofertas.map((o) => o.inmueble),
    ...d.visitas.filter((v) => !v.tipo).map((v) => v.inmueble),
    ...d.conversaciones.map((c) => c.tema),
  ])
  const vinculados = new Set(
    d.clientes.flatMap((c) =>
      c.vinculos
        .filter((v) => v.relacion !== "Es propietaria o propietario")
        .map((v) => v.inmueble)
    )
  )
  const hoy = fechaDe(new Date())
  const resumen = (lista: Inmueble[]) => ({
    total: lista.length,
    publicados: lista.filter((i) => estaPublicado(i.sitio)).length,
    precio: media(lista.flatMap((i) => i.precioVenta ?? [])),
    area: Math.round(media(lista.map((i) => i.areaConstruida || i.areaTotal))),
  })

  return {
    total: todos.length,
    publicados: publicados.length,
    valor,
    precio: media(publicados.flatMap((i) => i.precioVenta ?? [])),
    nuevos: comparar(
      publicados.map((i) => publicadoDesde(i, d)),
      r
    ),
    ciudades: grupos(todos, (i) => i.ciudad).map(([nombre, lista]) => ({
      nombre,
      ...resumen(lista),
    })),
    tipos: grupos(todos, (i) => i.tipo).map(([nombre, lista]) => ({
      nombre,
      ...resumen(lista),
    })),
    sinInteres: publicados
      .filter(
        (i) =>
          !conInteres.has(i.titulo) &&
          !vinculados.has(i.id) &&
          !i.interesados?.length
      )
      .map((inmueble) => {
        const desde = publicadoDesde(inmueble, d)
        return {
          inmueble,
          dias: desde
            ? diasDe({ desde: fechaDe(new Date(desde)), hasta: hoy }) - 1
            : 0,
        }
      })
      .sort((a, b) => b.dias - a.dias),
    /** Aparte: sus unidades no se suman a los inmuebles. */
    proyectos: d.proyectos
      .filter((p) => !solo || p.asesor === solo.id)
      .map((proyecto) => ({ proyecto, ...unidades(proyecto) }))
      .sort((a, b) => b.libres - a.libres),
  }
}
