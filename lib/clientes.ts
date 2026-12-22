/* Clientes: las mismas personas de las ofertas, solicitudes, visitas y
   publicaciones de ejemplo. Los reemplaza la API cuando exista el servidor. */
import { crearAlmacen } from "@/lib/almacen"
import {
  abierta,
  reemplazar,
  solicitudes,
  visitas,
  type Evento,
  type Oferta,
  type Publicacion,
  type Solicitud,
  type Visita,
} from "@/lib/casos"
import {
  asignarConversacion,
  cierreDe,
  ultimaRespuesta,
  type Conversacion,
} from "@/lib/conversaciones"
import { pesos, type Inmueble } from "@/lib/inmuebles"
import { estadoDe, guardarOferta } from "@/lib/ofertas"
import type { Sede } from "@/lib/sedes"
import { horaCorta } from "@/lib/sesiones"
import { nombreDeSesion } from "@/lib/session"
import { nombreCompleto, usuarios, type Usuario } from "@/lib/usuarios"

export const ETAPAS_CLIENTE = [
  "Nuevo",
  "En proceso",
  "Convertido",
  "Recuperado",
  "Perdido",
] as const
export type EtapaCliente = (typeof ETAPAS_CLIENTE)[number]
export const insigniaEtapaCliente = {
  Nuevo: "info",
  "En proceso": "secondary",
  Convertido: "success",
  Recuperado: "brand",
  Perdido: "secondary",
} as const

export const INTERESES = ["Compra", "Venta", "Compra y venta"] as const
export type Interes = (typeof INTERESES)[number]

export const ORIGENES = [
  "Página web",
  "Chat web",
  "Fincaraiz",
  "Metrocuadrado",
  "Mercado Libre",
  "Proppit",
  "Doomos",
  "Luxury Estate",
  "Facebook",
  "Llamada directa",
  "Referido",
  "Valla u oficina",
]
export const MOTIVOS_PERDIDA = [
  "Compró en otro lugar",
  "El presupuesto no alcanza",
  "No encontró lo que busca",
  "Dejó de responder",
  "Otro",
]
export const TIPOS_GESTION = [
  "Llamada",
  "WhatsApp",
  "Correo",
  "Reunión",
  "Visita",
  "Nota interna",
] as const
export type TipoGestion = (typeof TIPOS_GESTION)[number]
export const RESULTADOS = [
  "Contestó",
  "No contestó",
  "Pidió volver a llamar",
  "Pidió una visita",
  "Ya no le interesa",
]
/** Lo que se programa y con qué gestión se cumple. */
export const PASOS: Record<string, TipoGestion> = {
  Llamar: "Llamada",
  Escribir: "WhatsApp",
  Visita: "Visita",
  Reunión: "Reunión",
}
export const RELACIONES = [
  "Le interesa",
  "Quiere visitarlo",
  "Ya lo visitó",
  "Es propietaria o propietario",
]

export type Gestion = {
  fecha: string
  quien: string
  tipo: TipoGestion
  resultado?: string
  texto: string
}

export type Busca = {
  tipo?: string
  zona?: string
  alcobas?: string
  presupuesto?: number
  pago?: string
  nota?: string
}

export type Cliente = {
  id: string
  nombre: string
  apellidos: string
  movil: string
  correo?: string
  ciudad?: string
  /** Cómo aparece en ofertas, solicitudes y visitas. No cambia al corregir
      el nombre; falta si otra persona ya se llama igual. */
  clave?: string
  /** La plataforma comprobó su identidad. */
  verificado?: boolean
  /** Último ingreso a su cuenta; falta si no tiene cuenta. */
  cuenta?: string
  interes: Interes
  origen: string
  embudo: string
  etapa: EtapaCliente
  /** Desde cuándo está en la etapa. */
  enEtapa: string
  perdida?: string
  /** Id de quien lo atiende; vacío si nadie. */
  asesor: string
  llego: string
  busca: Busca
  siguiente?: {
    tipo: string
    texto: string
    fecha: string
    hora: string
    asesor: string
  }
  vinculos: { inmueble: string; relacion: string }[]
  gestiones: Gestion[]
  /** Cambios de datos, etapa, asesor e inmuebles. */
  historial: Evento[]
}

export type Embudo = {
  id: string
  nombre: string
  /** Id de la sede; vacío, toda la empresa. */
  sede: string
  /** Tipos de usuario que lo ven; vacío, todos. */
  tipos: string[]
}

export const embudos = crearAlmacen<Embudo[]>("serrano-admin:embudos", [
  { id: "clientes", nombre: "Clientes", sede: "", tipos: [] },
  { id: "journey", nombre: "Customer Journey", sede: "", tipos: [] },
  { id: "propietarios", nombre: "Propietarios", sede: "", tipos: [] },
])

/* ---------- Fechas ---------- */

const DIA = 86_400_000
const hace = (dias: number) => new Date(Date.now() - dias * DIA).toISOString()
const medianoche = (fecha: Date) => fecha.setHours(0, 0, 0, 0)

/** Días de calendario desde una fecha. */
export const diasDesde = (iso: string) =>
  Math.round((medianoche(new Date()) - medianoche(new Date(iso))) / DIA)

export function haceCuanto(iso: string) {
  const n = diasDesde(iso)
  if (n <= 0) return "Hoy"
  if (n === 1) return "Ayer"
  return n < 60 ? `Hace ${n} días` : `Hace ${Math.floor(n / 30)} meses`
}

export const cuantosDias = (n: number) =>
  n <= 0 ? "Desde hoy" : `${n} ${n === 1 ? "día" : "días"}`

/** AAAA-MM-DD de hoy o de los próximos días. */
export const enDias = (n = 0) =>
  new Date(Date.now() + n * DIA).toLocaleDateString("sv-SE")

/** «Viernes 27 de noviembre, 10:00 a. m.» */
export function cuandoEs({ fecha, hora }: { fecha: string; hora: string }) {
  const dia = new Date(`${fecha}T00:00`)
    .toLocaleDateString("es-CO", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
    .replace(",", "")
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${horaCorta(hora)}`
}

/** «hace 2 días» de los casos de ejemplo a una fecha. */
export function haceTexto(cuando = "") {
  const m = cuando.match(/hace (\d+) (hora|día|semana|mes)/)
  if (!m) return undefined
  const dias = { hora: 1 / 24, día: 1, semana: 7, mes: 30 }[m[2]] ?? 0
  return hace(Number(m[1]) * dias)
}

/* ---------- Clientes de ejemplo ---------- */

const EQUIPO: Record<string, string> = { dr: "Daniel Ruiz", pr: "Paula Rey" }

function cliente(
  n: number,
  nombre: string,
  apellidos: string,
  fin: string,
  interes: Interes,
  etapa: EtapaCliente,
  origen: string,
  asesor: string,
  /** Días desde el último contacto; `null` si nunca lo hubo. */
  contacto: number | null,
  /** Días desde que llegó. */
  llego: number,
  extra: Partial<Cliente> = {}
): Cliente {
  const usuario = `${nombre}.${apellidos || "ventas"}`
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s/g, "")
    .toLowerCase()
  const cambio = Math.max(Math.min(llego - 1, (contacto ?? 0) + 6), 0)
  return {
    id: `CL-${String(n).padStart(3, "0")}`,
    nombre,
    apellidos,
    clave: `${nombre} ${apellidos}`.trim(),
    movil: `+57 300 555 ${fin}`,
    correo: `${usuario}@correo.com`,
    ciudad: "Bucaramanga",
    verificado: true,
    cuenta: hace(contacto ?? 0),
    interes,
    origen,
    embudo: "clientes",
    etapa,
    enEtapa: hace(etapa === "Nuevo" ? llego : cambio),
    asesor,
    llego: hace(llego),
    busca: {},
    vinculos: [],
    gestiones:
      contacto === null
        ? []
        : [
            {
              fecha: hace(contacto),
              quien: EQUIPO[asesor],
              tipo: "Llamada",
              resultado: "Contestó",
              texto: "Se resolvieron sus dudas.",
            },
          ],
    historial:
      etapa === "Nuevo"
        ? []
        : [
            {
              fecha: hace(cambio),
              quien: EQUIPO[asesor],
              texto: "Movió la etapa",
              campo: "Etapa",
              antes: "Nuevo",
              despues: etapa,
              ejemplo: true,
            },
          ],
    ...extra,
  }
}

const SIN_CUENTA = { cuenta: undefined, verificado: undefined }
const PROPIETARIOS = { embudo: "propietarios" }

// prettier-ignore
export const clientes = crearAlmacen<Cliente[]>("serrano-admin:clientes", [
  cliente(1, "Sofía", "Ardila", "0111", "Compra", "En proceso", "Página web", "dr", 0, 21, {
    busca: { tipo: "Casa", zona: "Lagos del Cacique y Ruitoque", alcobas: "4 o más", presupuesto: 980e6, pago: "Crédito y recursos propios" },
    siguiente: { tipo: "Llamar", texto: "Llamar para resolver dudas del crédito", fecha: enDias(2), hora: "10:00", asesor: "dr" },
    vinculos: [{ inmueble: "SR-0131", relacion: "Ya lo visitó" }],
    gestiones: [
      { fecha: hace(8), quien: "Daniel Ruiz", tipo: "WhatsApp", texto: "Se enviaron tres opciones en Floridablanca." },
      { fecha: hace(0), quien: "Daniel Ruiz", tipo: "Llamada", resultado: "Pidió volver a llamar", texto: "Preguntó por la cuota inicial. Quiere volver a hablar esta semana." },
    ],
  }),
  cliente(2, "Camila", "Rodríguez", "0142", "Compra y venta", "Convertido", "Referido", "dr", 1, 210, {
    busca: { tipo: "Casa", zona: "Floridablanca", alcobas: "4 o más", presupuesto: 900e6, pago: "Crédito y recursos propios" },
  }),
  cliente(3, "Mateo", "Ríos", "0113", "Compra", "Nuevo", "Fincaraiz", "pr", null, 1, { ...SIN_CUENTA, busca: { tipo: "Apartamento" } }),
  cliente(4, "Luis", "Prada", "0114", "Compra y venta", "En proceso", "Chat web", "dr", 2, 34, { busca: { tipo: "Apartamento", zona: "Cabecera", presupuesto: 430e6 } }),
  cliente(5, "Jorge", "Pardo", "0115", "Venta", "En proceso", "Llamada directa", "pr", 5, 120),
  cliente(6, "Marta", "Gómez", "0116", "Venta", "Recuperado", "Valla u oficina", "pr", 12, 180),
  cliente(7, "Ana", "Torres", "0117", "Compra", "En proceso", "Metrocuadrado", "pr", 34, 60, { busca: { tipo: "Apartamento", zona: "Cabecera", alcobas: "3 o más", presupuesto: 420e6, pago: "Crédito y recursos propios" } }),
  cliente(8, "Andrés", "Vargas", "0118", "Venta", "En proceso", "Facebook", "dr", 3, 45),
  cliente(9, "Mariana", "Torres", "0119", "Compra", "En proceso", "Página web", "dr", 1, 40, { busca: { tipo: "Casa", zona: "Ruitoque", presupuesto: 1_250e6, pago: "Crédito y recursos propios" } }),
  cliente(10, "Ricardo", "Salas", "0120", "Compra", "En proceso", "Metrocuadrado", "dr", 4, 50, { busca: { tipo: "Casa", presupuesto: 620e6, pago: "De contado" } }),
  cliente(11, "Felipe", "Ortiz", "0121", "Compra", "En proceso", "Página web", "dr", 2, 33, { busca: { tipo: "Apartamento", zona: "Piedecuesta", presupuesto: 480e6 } }),
  cliente(12, "Carlos", "Peña", "0122", "Compra", "En proceso", "Fincaraiz", "dr", 1, 9, { busca: { tipo: "Apartamento", presupuesto: 420e6, pago: "De contado" } }),
  cliente(13, "Andrés", "Martínez", "0123", "Compra", "En proceso", "Mercado Libre", "dr", 6, 28, { busca: { tipo: "Casa", presupuesto: 1_200e6, pago: "De contado" } }),
  cliente(14, "Elena", "Cruz", "0124", "Compra", "En proceso", "Proppit", "pr", 2, 15, { ciudad: "Piedecuesta", busca: { tipo: "Lote", zona: "Piedecuesta", presupuesto: 310e6 } }),
  cliente(15, "Natalia", "Cruz", "0125", "Compra", "En proceso", "Chat web", "dr", 7, 38, { busca: { tipo: "Apartamento", zona: "Cañaveral" } }),
  cliente(16, "Pedro", "Gil", "0126", "Compra", "En proceso", "Llamada directa", "pr", 4, 22, { busca: { tipo: "Oficina", zona: "Sotomayor", presupuesto: 255e6 } }),
  cliente(17, "Lucía", "Mora", "0127", "Compra", "Convertido", "Referido", "dr", 3, 110, { busca: { tipo: "Apartamento", zona: "Ruitoque" } }),
  cliente(18, "Rosa", "León", "0128", "Compra", "Convertido", "Página web", "dr", 9, 150, { ciudad: "Girón" }),
  cliente(19, "Natalia", "Ortiz", "0129", "Compra", "Perdido", "Facebook", "dr", 61, 90, { perdida: "Compró en otro lugar" }),
  cliente(20, "Nora", "Díaz", "0130", "Compra", "En proceso", "Doomos", "dr", 2, 6, { busca: { tipo: "Apartamento" } }),
  cliente(21, "Iván", "Rojas", "0131", "Compra", "En proceso", "Metrocuadrado", "pr", 1, 5, { busca: { tipo: "Oficina" } }),
  cliente(22, "Jorge", "Ruiz", "0132", "Compra", "En proceso", "Fincaraiz", "pr", 3, 8, { busca: { tipo: "Oficina" } }),
  cliente(23, "Laura", "Pinzón", "0133", "Compra", "Nuevo", "Luxury Estate", "pr", 1, 2, { ...SIN_CUENTA, busca: { tipo: "Casa" } }),
  cliente(24, "Óscar", "Niño", "0134", "Venta", "Nuevo", "Valla u oficina", "dr", 40, 41, SIN_CUENTA),
  cliente(25, "Diego", "Serrano", "0135", "Compra", "Convertido", "Llamada directa", "pr", 9, 95, { busca: { tipo: "Oficina" } }),
  cliente(26, "Rodrigo", "Mantilla", "0136", "Venta", "En proceso", "Página web", "pr", 3, 62, PROPIETARIOS),
  cliente(27, "Gloria", "Ortega", "0137", "Venta", "Convertido", "Referido", "dr", 5, 130, { ...PROPIETARIOS, ciudad: "Floridablanca" }),
  cliente(28, "Julián", "Pardo", "0138", "Venta", "Nuevo", "Página web", "dr", null, 1, { ...PROPIETARIOS, ciudad: "Piedecuesta" }),
  cliente(29, "Constructora Prisma", "", "0139", "Venta", "Convertido", "Llamada directa", "dr", 8, 75, { ...PROPIETARIOS, ciudad: "Piedecuesta" }),
])

/* ---------- Consultas ---------- */

export const nombreCliente = (c: Pick<Cliente, "nombre" | "apellidos">) =>
  `${c.nombre} ${c.apellidos}`.trim()

export const inicialesCliente = (c: Cliente) =>
  nombreCliente(c)
    .split(" ")
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join("")
    .toUpperCase()

export const digitos = (s: string) => s.replace(/\D/g, "")

export const conMovil = (lista: Cliente[], movil: string, salvo?: string) =>
  lista.find((c) => c.id !== salvo && digitos(c.movil) === digitos(movil))

/** Cuándo se habló de verdad por última vez. */
export const ultimoContacto = (c: Cliente) =>
  [
    ...c.gestiones
      .filter((g) => g.tipo !== "Nota interna" && g.resultado !== "No contestó")
      .map((g) => g.fecha),
    ultimaRespuesta(c.clave) ?? "",
  ]
    .filter(Boolean)
    .sort()
    .at(-1)

export const abierto = (c: Cliente) =>
  c.etapa !== "Convertido" && c.etapa !== "Perdido"

export const DIAS_SIN_CONTACTO = 30
export const diasSinContacto = (c: Cliente) =>
  diasDesde(ultimoContacto(c) ?? c.llego)
export const olvidado = (c: Cliente) =>
  abierto(c) && diasSinContacto(c) >= DIAS_SIN_CONTACTO

/** Los embudos que ve una persona. */
export const embudosDe = (
  lista: Embudo[],
  yo: Usuario | null,
  sedes: Sede[],
  todos: boolean
) =>
  lista.filter(
    (e) =>
      todos ||
      ((!e.sede || sedes.find((s) => s.id === e.sede)?.nombre === yo?.sede) &&
        (!e.tipos.length || !!yo?.tipos.some((t) => e.tipos.includes(t))))
  )

export function permisosClientes(
  yo: Usuario | null,
  puede: (permiso: string) => boolean
) {
  const segun = (todo: string, propio: string) => (c: Cliente) =>
    puede(todo) || (puede(propio) && !!yo && c.asesor === yo.id)
  const ver = segun("ver-cualquier-cliente", "ver-solo-sus-clientes")
  const y = (regla: (c: Cliente) => boolean) => (c: Cliente) =>
    ver(c) && regla(c)
  return {
    seccion: puede("ver-cualquier-cliente") || puede("ver-solo-sus-clientes"),
    ver,
    crear: puede("crear-clientes"),
    modificar: y(
      segun("modificar-cualquier-cliente", "modificar-solo-sus-clientes")
    ),
    asignar: y(
      segun(
        "asignar-cualquier-cliente-a-otro-usuario",
        "asignar-sus-clientes-a-otro-usuario"
      )
    ),
    eliminar: y(
      segun("eliminar-cualquier-cliente", "eliminar-solo-sus-clientes")
    ),
    /** Elige a quien sea al crear; si no, queda para quien lo crea. */
    elegirAsesor: puede("asignar-cualquier-cliente-a-otro-usuario"),
    embudos: puede("crear-y-modificar-embudos"),
  }
}

/* ---------- Lo que tiene en la plataforma ---------- */

export type Casos = {
  ofertas: Oferta[]
  solicitudes: Solicitud[]
  visitas: Visita[]
  publicaciones: Publicacion[]
  inmuebles: Inmueble[]
  conversaciones: Conversacion[]
}

/** Solo lo que es de este cliente. */
export function casosDe(c: Cliente, todo: Casos): Casos {
  const suyo = (nombre: string) => !!c.clave && nombre === c.clave
  return {
    ofertas: todo.ofertas.filter((o) => suyo(o.comprador) || suyo(o.vendedor)),
    solicitudes: todo.solicitudes.filter((s) => suyo(s.cliente)),
    visitas: todo.visitas.filter((v) => !v.tipo && suyo(v.cliente)),
    publicaciones: todo.publicaciones.filter((p) => suyo(p.cliente)),
    inmuebles: todo.inmuebles.filter((i) => suyo(i.propietario)),
    conversaciones: todo.conversaciones.filter((v) => suyo(v.cliente)),
  }
}

/** Lo que todavía está en marcha: con esto no se puede borrar. */
export const enMarcha = (de: Casos) =>
  de.ofertas.filter((o) => !o.cierre).length +
  de.solicitudes.filter(abierta).length +
  de.visitas.length +
  de.conversaciones.filter((v) => !cierreDe(v)).length +
  de.inmuebles.length +
  de.publicaciones.filter(
    (p) => p.estado !== "Publicado" && p.estado !== "Rechazado"
  ).length

export type Vinculado = {
  titulo: string
  /** Código del inmueble; falta si es un proyecto. */
  codigo?: string
  detalle: string
  oferta?: Oferta
  /** Lo añadió el equipo: se puede quitar. */
  manual?: boolean
}

/** Sus inmuebles y los que ofertó, va a visitar o le vinculó el equipo. */
export function vinculadosDe(
  c: Cliente,
  de: Casos,
  inventario: Inmueble[]
): Vinculado[] {
  const lista: Vinculado[] = []
  const codigo = (titulo: string) =>
    inventario.find((i) => i.titulo === titulo)?.id
  const poner = (v: Vinculado) => {
    if (!lista.some((x) => x.titulo === v.titulo))
      lista.push({ codigo: codigo(v.titulo), ...v })
  }
  for (const i of de.inmuebles)
    poner({ titulo: i.titulo, detalle: "Es propietaria o propietario" })
  for (const o of [...de.ofertas].sort(
    (a, b) => Number(!!a.cierre) - Number(!!b.cierre)
  ))
    if (o.comprador === c.clave)
      poner({
        titulo: o.inmueble,
        detalle: `Oferta: ${estadoDe(o).texto.toLowerCase()}`,
        oferta: o,
      })
  for (const v of c.vinculos) {
    const i = inventario.find((x) => x.id === v.inmueble)
    if (i) poner({ titulo: i.titulo, detalle: v.relacion, manual: true })
  }
  for (const v of de.visitas)
    poner({ titulo: v.inmueble, detalle: "Visita agendada" })
  return lista
}

export type Movimiento = {
  clave: string
  /** Falta en algunos casos de ejemplo. */
  fecha?: string
  clase: "Gestiones" | "Plataforma" | "Equipo"
  titulo: string
  detalle: string
  quien: string
}

/** Todo lo que ha pasado, de lo más reciente a lo más antiguo. */
export function movimientosDe(c: Cliente, de: Casos): Movimiento[] {
  const quien = nombreCliente(c)
  const plataforma = (clave: string, titulo: string, detalle: string) => ({
    clave,
    clase: "Plataforma" as const,
    titulo,
    detalle,
    quien,
  })
  const lista: Movimiento[] = [
    ...c.gestiones.map((g, n) => ({
      clave: `g${n}`,
      fecha: g.fecha,
      clase: "Gestiones" as const,
      titulo: g.resultado ? `${g.tipo} · ${g.resultado}` : g.tipo,
      detalle: g.texto,
      quien: g.quien,
    })),
    ...c.historial.map((e, n) => ({
      clave: `h${n}`,
      fecha: e.fecha,
      clase: "Equipo" as const,
      titulo: e.texto,
      detalle: e.despues
        ? `${e.campo}: ${e.antes ? `de ${e.antes} a ` : ""}${e.despues}`
        : "",
      quien: e.quien,
    })),
    ...de.ofertas
      .filter((o) => o.comprador === c.clave)
      .map((o) => ({
        ...plataforma(
          o.id,
          "Envió una oferta",
          `${pesos(o.valor)} por ${o.inmueble}`
        ),
        fecha: haceTexto(o.cuando),
      })),
    ...de.solicitudes.map((s) => ({
      ...plataforma(
        s.id,
        s.clase === "credito" ? "Pidió un crédito" : "Pidió un seguro",
        `${s.producto} · ${s.inmueble}`
      ),
      fecha: haceTexto(s.cuando),
    })),
    ...de.publicaciones.map((p) => ({
      ...plataforma(
        p.id,
        p.tipo === "Proyecto" ? "Publicó un proyecto" : "Publicó un inmueble",
        p.titulo
      ),
      fecha: haceTexto(p.cuando),
    })),
    {
      ...plataforma(
        "llegada",
        c.cuenta ? "Creó su cuenta" : "Llegó como cliente",
        `Origen: ${c.origen}`
      ),
      fecha: c.llego,
    },
  ]
  return lista.sort((a, b) => (b.fecha ?? "").localeCompare(a.fecha ?? ""))
}

/* ---------- Cambios ---------- */

type Dato = Omit<Evento, "fecha" | "quien">

/** `false` si el navegador no dejó guardar. */
export function guardarCliente(
  c: Cliente,
  cambio: Partial<Cliente>,
  notas: Dato[] = []
) {
  const fecha = new Date().toISOString()
  const quien = nombreDeSesion()
  return reemplazar(clientes, {
    ...c,
    ...cambio,
    historial: [...c.historial, ...notas.map((n) => ({ ...n, fecha, quien }))],
  })
}

export function crearCliente(
  datos: Omit<
    Cliente,
    | "id"
    | "clave"
    | "etapa"
    | "enEtapa"
    | "llego"
    | "vinculos"
    | "gestiones"
    | "historial"
  >
) {
  const lista = clientes.leer()
  const ahora = new Date().toISOString()
  const ultimo = Math.max(0, ...lista.map((c) => Number(c.id.slice(3))))
  const clave = nombreCliente(datos)
  const nuevo: Cliente = {
    ...datos,
    id: `CL-${String(ultimo + 1).padStart(3, "0")}`,
    clave: lista.some((c) => c.clave === clave) ? undefined : clave,
    etapa: "Nuevo",
    enEtapa: ahora,
    llego: ahora,
    vinculos: [],
    gestiones: [],
    historial: [
      { fecha: ahora, quien: nombreDeSesion(), texto: "Creó el cliente" },
    ],
  }
  return clientes.guardar([nuevo, ...lista]) ? nuevo : undefined
}

export const borrarCliente = (id: string) =>
  clientes.guardar(clientes.leer().filter((c) => c.id !== id))

export function moverCliente(
  c: Cliente,
  a: { etapa: EtapaCliente; embudo: Embudo; perdida?: string; nota?: string }
) {
  const antes = embudos.leer().find((e) => e.id === c.embudo)?.nombre
  const motivo = [a.perdida, a.nota?.trim()].filter(Boolean).join(". ")
  const notas: Dato[] = []
  if (a.etapa !== c.etapa)
    notas.push({
      texto: "Movió la etapa",
      campo: "Etapa",
      antes: c.etapa,
      despues: a.etapa,
    })
  if (a.embudo.id !== c.embudo)
    notas.push({
      texto: "Cambió el embudo",
      campo: "Embudo",
      antes,
      despues: a.embudo.nombre,
    })
  if (notas[0] && motivo) notas[0].motivo = motivo
  return guardarCliente(
    c,
    {
      etapa: a.etapa,
      embudo: a.embudo.id,
      perdida: a.etapa === "Perdido" ? a.perdida : undefined,
      enEtapa: notas.length ? new Date().toISOString() : c.enEtapa,
    },
    notas
  )
}

/** Lo que hoy lleva la misma persona y puede pasar con el cliente. */
export const paraPasar = (c: Cliente, de: Casos) => ({
  visitas: de.visitas.filter((v) => v.asesor === c.asesor),
  ofertas: de.ofertas.filter(
    (o) => !o.cierre && o.comprador === c.clave && o.asesor === c.asesor
  ),
  solicitudes: de.solicitudes.filter(
    (s) => abierta(s) && s.asesor === c.asesor
  ),
  conversaciones: de.conversaciones.filter(
    (v) => !cierreDe(v) && v.asesor === c.asesor
  ),
})

export function cambiarAsesor(
  c: Cliente,
  nuevo: Usuario,
  de: Casos,
  pasar: { agenda: boolean; casos: boolean },
  motivo: string
) {
  const anterior = usuarios.leer().find((u) => u.id === c.asesor)
  const dato = {
    campo: "Asesor",
    antes: anterior ? nombreCompleto(anterior) : "Sin asignar",
    despues: nombreCompleto(nuevo),
    motivo,
  }
  const suyo = paraPasar(c, de)
  const guardado = guardarCliente(
    c,
    {
      asesor: nuevo.id,
      siguiente:
        c.siguiente && pasar.agenda
          ? { ...c.siguiente, asesor: nuevo.id }
          : c.siguiente,
    },
    [{ texto: "Cambió el asesor", ...dato }]
  )
  if (!guardado) return false
  if (pasar.agenda)
    for (const v of suyo.visitas)
      reemplazar(visitas, { ...v, asesor: nuevo.id })
  if (pasar.casos) {
    const quien = nombreDeSesion()
    for (const v of suyo.conversaciones)
      asignarConversacion(v.id, quien, nuevo, motivo)
    for (const o of suyo.ofertas)
      guardarOferta(o, { asesor: nuevo.id }, quien, {
        accion: "Cambió el asesor",
        ...dato,
      })
    for (const s of suyo.solicitudes)
      reemplazar(solicitudes, {
        ...s,
        asesor: nuevo.id,
        historial: [
          ...(s.historial ?? []),
          {
            fecha: new Date().toISOString(),
            quien,
            texto: "Cambió el asesor",
            ...dato,
          },
        ],
      })
  }
  return true
}
