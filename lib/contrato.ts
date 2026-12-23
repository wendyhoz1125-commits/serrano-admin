/* La minuta de las publicaciones y las variables que la llenan. */
import { crearAlmacen } from "@/lib/almacen"
import type { Publicacion } from "@/lib/casos"
import { configuracion } from "@/lib/configuracion"
import { pesos } from "@/lib/inmuebles"
import { proyectos } from "@/lib/proyectos"
import { detalleDe } from "@/lib/publicacion-detalle"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

/** Cada variable se escribe en el texto como «{clave}». */
export const VARIABLES = [
  {
    grupo: "Propietario",
    campos: [
      ["propietario", "Nombre"],
      ["documento", "Documento"],
      ["telefono", "Teléfono"],
      ["correo", "Correo"],
    ],
  },
  {
    grupo: "Inmueble",
    campos: [
      ["inmueble", "Título"],
      ["tipo", "Tipo"],
      ["ciudad", "Ciudad"],
      ["barrio", "Barrio"],
      ["direccion", "Dirección"],
      ["conjunto", "Conjunto"],
      ["numero", "Número"],
      ["area", "Área"],
      ["estrato", "Estrato"],
      ["habitaciones", "Habitaciones"],
      ["banos", "Baños"],
      ["parqueaderos", "Parqueaderos"],
      ["situacion", "Deuda o hipoteca"],
    ],
  },
  {
    grupo: "Negocio",
    campos: [
      ["valor", "Valor"],
      ["valor_letras", "Valor en letras"],
      ["administracion", "Administración"],
      ["gastos_notariales", "Gastos notariales"],
      ["retencion", "Retención"],
      ["exclusividad", "Exclusividad"],
      ["asesor", "Asesor"],
      ["fecha", "Fecha de hoy"],
    ],
  },
] as const

export const CONTRATO = [
  "<h1>CONTRATO DE CORRETAJE</h1>",
  "<p>En {ciudad}, el {fecha}, entre <b>Serrano Inmobiliaria</b> y <b>{propietario}</b>, identificado con {documento}, en adelante el propietario, se acuerda la promoción de <b>{inmueble}</b> ({tipo}), ubicado en {direccion}, barrio {barrio}, por un valor de <b>{valor}</b> ({valor_letras}).</p>",
  "<h2>1. Objeto</h2>",
  "<p>Serrano publica el inmueble, atiende a los interesados y acompaña el negocio hasta la entrega.</p>",
  "<h2>2. Obligaciones del propietario</h2>",
  "<p>Entregar información veraz, los documentos pedidos y permitir las visitas.</p>",
  "<h2>3. Comisión y vigencia</h2>",
  "<p>Según lo acordado por las partes.</p>",
  "<p>Asesor a cargo: {asesor}.</p>",
].join("")

export const contratoGeneral = crearAlmacen<string>(
  "serrano-admin:contrato",
  CONTRATO
)

const escapar = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Los textos guardados sin formato se muestran por párrafos. */
export const comoHtml = (texto: string) =>
  texto.trimStart().startsWith("<")
    ? texto
    : escapar(texto)
        .split(/\n{2,}/)
        .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
        .join("")

const UNIDADES = [
  "",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
  "diez",
  "once",
  "doce",
  "trece",
  "catorce",
  "quince",
  "dieciséis",
  "diecisiete",
  "dieciocho",
  "diecinueve",
  "veinte",
  "veintiuno",
  "veintidós",
  "veintitrés",
  "veinticuatro",
  "veinticinco",
  "veintiséis",
  "veintisiete",
  "veintiocho",
  "veintinueve",
]
const DECENAS = [
  "",
  "",
  "",
  "treinta",
  "cuarenta",
  "cincuenta",
  "sesenta",
  "setenta",
  "ochenta",
  "noventa",
]
const CENTENAS = [
  "",
  "ciento",
  "doscientos",
  "trescientos",
  "cuatrocientos",
  "quinientos",
  "seiscientos",
  "setecientos",
  "ochocientos",
  "novecientos",
]

function letras(n: number): string {
  if (n < 30) return UNIDADES[n]
  if (n < 100)
    return (
      DECENAS[Math.floor(n / 10)] + (n % 10 ? ` y ${UNIDADES[n % 10]}` : "")
    )
  if (n === 100) return "cien"
  if (n < 1000)
    return `${CENTENAS[Math.floor(n / 100)]} ${letras(n % 100)}`.trim()
  const [base, uno, varios] =
    n < 1e6 ? [1000, "mil", "mil"] : [1e6, "un millón", "millones"]
  const veces = Math.floor(n / base)
  /* «veintiún mil», «un millón»: «uno» se acorta delante. */
  const cuantos = letras(veces)
    .replace(/veintiuno$/, "veintiún")
    .replace(/uno$/, "un")
  return `${veces === 1 ? uno : `${cuantos} ${varios}`} ${letras(n % base)}`.trim()
}

export const enPesos = (n: number) =>
  `${letras(n) || "cero"}${n && n % 1e6 === 0 ? " de" : ""} pesos`

/** El valor de cada variable para una publicación. */
export function datosContrato(p: Publicacion): Record<string, string> {
  const i = detalleDe(p)
  const proyecto =
    p.tipo === "Proyecto"
      ? proyectos.leer().find((x) => x.nombre === p.titulo)
      : undefined
  const inmueble = p.tipo !== "Proyecto"
  const asesor = usuarios.leer().find((u) => u.id === p.asesor)
  const si = (v: unknown, texto = String(v)) =>
    inmueble && v !== undefined ? texto : "No aplica"

  const { gastos } = configuracion.leer()
  const datos: Record<string, string> = {
    propietario: p.cliente,
    documento: i.propietarioDocumento ?? "",
    telefono: i.propietarioTelefono ?? "",
    correo: i.propietarioCorreo ?? "",
    inmueble: p.titulo,
    tipo: p.tipo.toLowerCase(),
    ciudad: p.ciudad,
    barrio: proyecto?.barrio ?? i.zona,
    direccion: proyecto?.direccion ?? i.direccion,
    conjunto: si(i.conjunto),
    numero: si(i.numero),
    area: si(i.areaTotal, `${i.areaTotal} m²`),
    estrato: si(i.estrato),
    habitaciones: si(i.alcobas),
    banos: si(i.banos),
    parqueaderos: si(i.garajes),
    situacion: si(i.gravamen),
    valor: pesos(p.precio),
    valor_letras: enPesos(p.precio),
    administracion: si(i.administracion, pesos(i.administracion ?? 0)),
    gastos_notariales: pesos(Math.round(p.precio * gastos.notaria)),
    retencion: pesos(Math.round(p.precio * gastos.retencion)),
    exclusividad: i.exclusiva ? "con exclusividad" : "sin exclusividad",
    asesor: asesor ? nombreCompleto(asesor) : "Sin asignar",
    fecha: new Date().toLocaleDateString("es-CO", { dateStyle: "long" }),
  }
  return datos
}

export function llenarContrato(plantilla: string, p: Publicacion) {
  const datos = datosContrato(p)
  return comoHtml(plantilla).replace(
    /\{([a-z_]+)\}/g,
    (campo, clave: string) => (clave in datos ? escapar(datos[clave]) : campo)
  )
}
