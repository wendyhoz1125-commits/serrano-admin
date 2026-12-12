/* Quién creó o editó cada inmueble y proyecto, con el antes y el porqué. */
import { crearAlmacen } from "@/lib/almacen"
import type { Evento } from "@/lib/casos"
import type { Inmueble } from "@/lib/inmuebles"
import type { Persona, Proyecto, Tipologia } from "@/lib/proyectos"
import { nombreDeSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

export const historialFichas = crearAlmacen<Record<string, Evento[]>>(
  "serrano-admin:historial-fichas",
  {}
)

type Ficha = Inmueble | Proyecto

/* El orden es el de la pantalla. Lo que mueve el sistema solo (visitas,
   interesados) no se anota. */
const CAMPOS_INMUEBLE: Partial<Record<keyof Inmueble, string>> = {
  titulo: "Título",
  tipo: "Tipo",
  ciudad: "Ciudad",
  comuna: "Comuna",
  zona: "Zona",
  conjunto: "Conjunto",
  direccion: "Dirección",
  numero: "Número",
  precioVenta: "Precio de venta",
  precioArriendo: "Canon de arriendo",
  administracion: "Administración",
  areaTotal: "Área total",
  areaConstruida: "Área construida",
  areaPrivada: "Área privada",
  alcobas: "Alcobas",
  banos: "Baños",
  garajes: "Garajes",
  estrato: "Estrato",
  estado: "Estado del inmueble",
  anio: "Año de construcción",
  piso: "Piso",
  vista: "Vista",
  caracteristicas: "Características",
  cercanos: "Sitios cercanos",
  descripcion: "Descripción",
  descripcionEn: "Descripción en inglés",
  video: "Video",
  recorrido: "Recorrido virtual",
  gravamen: "Gravamen",
  entidad: "Entidad",
  deuda: "Deuda",
  ocupacion: "Ocupación",
  entrega: "Fecha de entrega",
  canonActual: "Canon actual",
  disponibilidad: "Disponibilidad",
  sitio: "En el sitio web",
  aPortales: "Enviar a portales",
  portales: "Portales en los que está",
  propietario: "Propietario",
  propietarioDocumento: "Documento del propietario",
  propietarioTelefono: "Teléfono del propietario",
  propietarioCorreo: "Correo del propietario",
  contacto: "Contacto",
  asesor: "Asesor",
  documentos: "Documentos",
  fotos: "Fotos",
  observaciones: "Observaciones",
  nota: "Nota interna",
}

const CAMPOS_PROYECTO: Partial<Record<keyof Proyecto, string>> = {
  nombre: "Nombre",
  constructora: "Constructora",
  etapa: "Etapa",
  ciudad: "Ciudad",
  comuna: "Comuna",
  barrio: "Barrio",
  direccion: "Dirección",
  estrato: "Estrato",
  entrega: "Entrega",
  torres: "Torres",
  pisos: "Pisos por torre",
  descripcion: "Descripción",
  zonas: "Zonas comunes",
  tipologias: "Tipologías",
  separacion: "Separación",
  cuotaInicial: "Cuota inicial",
  cuotasObra: "Cuotas en obra",
  fiduciaria: "Fiduciaria",
  credito: "Crédito",
  leasing: "Leasing",
  subsidios: "Subsidios",
  ahorro: "Ahorro programado",
  contacto: "Contacto",
  representante: "Representante legal",
  asesor: "Asesor",
  documentos: "Documentos",
  fotos: "Fotos",
  observaciones: "Observaciones",
}

const esDinero = /precio|canon|administracion|deuda|separacion/i

/** Cómo se lee un valor; `undefined` si no tiene nada puesto. */
function leible(campo: string, v: unknown): string | undefined {
  if (v === undefined || v === null || v === "") return undefined
  if (campo === "asesor") {
    const u = usuarios.leer().find((x) => x.id === v)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  if (typeof v === "boolean") return v ? "Sí" : "No"
  if (typeof v === "number")
    return esDinero.test(campo) ? `$ ${v.toLocaleString("es-CO")}` : String(v)
  if (campo === "fotos") {
    const n = (v as unknown[]).length
    return n ? `${n} ${n === 1 ? "foto" : "fotos"}` : undefined
  }
  if (campo === "tipologias")
    return (v as Tipologia[])
      .map(
        (t) =>
          `${t.nombre}: ${t.area} m², ${t.alcobas} alcobas, ${t.unidades} unidades, desde $ ${t.precio.toLocaleString("es-CO")}`
      )
      .join("\n")
  if (Array.isArray(v)) return v.length ? v.join(", ") : undefined
  if (typeof v === "object") {
    const p = v as Persona
    return `${p.nombre} ${p.apellido}, ${p.telefono}, ${p.correo}`
  }
  return String(v)
}

/** Los campos que cambian de una versión a otra. */
export function cambiosDeFicha(antes: Ficha, despues: Ficha) {
  const campos = "nombre" in despues ? CAMPOS_PROYECTO : CAMPOS_INMUEBLE
  return Object.entries(campos).flatMap(([clave, campo]) => {
    const [a, d] = [antes, despues].map((f) => {
      const v = (f as unknown as Record<string, unknown>)[clave]
      /* Algunos proyectos solo tienen la portada. */
      return clave === "fotos" && !v && "foto" in f && f.foto ? [f.foto] : v
    })
    /* En las listas de casillas el orden no es un cambio. */
    const igual = (v: unknown) =>
      JSON.stringify(
        Array.isArray(v) && typeof v[0] === "string" ? [...v].sort() : v
      )
    if (igual(a) === igual(d)) return []
    const previo = leible(clave, a)
    const nuevo = leible(clave, d)
    if (previo === nuevo && clave !== "fotos") return []
    return [{ campo, antes: previo, despues: nuevo ?? "Sin dato" }]
  })
}

/* Recorrido de muestra para las fichas que aún no tienen nada anotado. */
function ejemplo(f: Ficha): Evento[] {
  const nombre = "nombre" in f ? "proyecto" : "inmueble"
  const asesor = leible("asesor", f.asesor)!
  const hace = (dias: number) =>
    new Date(Date.now() - dias * 86_400_000).toISOString()
  const base = { quien: asesor, ejemplo: true }
  const precio = "nombre" in f ? f.separacion : f.precioVenta
  return [
    {
      ...base,
      fecha: hace(30),
      texto: `Creó el ${nombre}`,
      campo: "Asesor",
      despues: asesor,
    },
    ...(precio
      ? [
          {
            ...base,
            fecha: hace(8),
            texto: `Editó el ${nombre}`,
            campo: "nombre" in f ? "Separación" : "Precio de venta",
            antes: leible("precio", Math.round((precio * 1.05) / 1e5) * 1e5),
            despues: leible("precio", precio)!,
            motivo: "Se ajustó después de hablar con el propietario.",
          },
        ]
      : []),
  ]
}

export const historialDeFicha = (
  f: Ficha,
  todo: Record<string, Evento[]> = historialFichas.leer()
) => todo[f.id] ?? ejemplo(f)

/** Se llama al guardar; `antes` falta cuando la ficha es nueva. */
export function anotarFicha(
  antes: Ficha | undefined,
  despues: Ficha,
  motivo?: string
) {
  const nombre = "nombre" in despues ? "proyecto" : "inmueble"
  const base = { fecha: new Date().toISOString(), quien: nombreDeSesion() }
  const nuevos: Evento[] = antes
    ? cambiosDeFicha(antes, despues).map((c) => ({
        ...base,
        ...c,
        texto: `Editó el ${nombre}`,
        motivo: motivo?.trim() || undefined,
      }))
    : [{ ...base, texto: `Creó el ${nombre}` }]
  if (!nuevos.length) return
  const todo = historialFichas.leer()
  historialFichas.guardar({
    ...todo,
    [despues.id]: [...(antes ? historialDeFicha(antes, todo) : []), ...nuevos],
  })
}
