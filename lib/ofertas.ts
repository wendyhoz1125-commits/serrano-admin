/* El flujo de ofertas, con las mismas etapas que ve el cliente en su
   plataforma, más lo que le toca a Serrano en cada una. */
import { ETAPAS_OFERTA, ofertas, reemplazar, type Oferta } from "@/lib/casos"
import { guardarInmueble, inmuebles } from "@/lib/inmuebles"
import { horaCorta } from "@/lib/sesiones"

export const PARTES = [
  {
    comprador: "Envía su oferta: monto, forma de pago y plazo de escrituras.",
    vendedor: "Todavía no la ve: le llega cuando el asesor la aprueba.",
    serrano: "El asesor la revisa: la envía al vendedor o pide corregirla.",
  },
  {
    comprador: "Espera la respuesta. Si hay contraoferta, la acepta o no.",
    vendedor: "Decide si acepta, contraoferta o rechaza.",
    serrano: "Revisa cada respuesta antes de que le llegue a la otra parte.",
  },
  {
    comprador: "Paga el 1 % del valor acordado.",
    vendedor: "Espera el apartado. Al llegar, el inmueble sale de la venta.",
    serrano: "Verifica el pago y le avisa al vendedor.",
  },
  {
    comprador: "Firma la promesa de forma digital y paga el 10 %.",
    vendedor: "Firma la promesa de compraventa de forma digital.",
    serrano: "Prepara la promesa, la envía y verifica cada firma.",
  },
  {
    comprador: "Paga el saldo (89 %) y firma las escrituras en la notaría.",
    vendedor: "Firma las escrituras, recibe el saldo y entrega el inmueble.",
    serrano: "Coordina la cita en la notaría y la entrega.",
  },
]

/** Lo que puede responder cada parte desde su plataforma. */
export const RESPUESTAS = {
  "vendedor-acepta": {
    de: "vendedor",
    accion: "Aceptó la oferta",
    mensaje: "Acepto. Quedo atento a los siguientes pasos.",
  },
  "vendedor-rechaza": {
    de: "vendedor",
    accion: "Rechazó la oferta",
    mensaje: "El valor está por debajo de lo que espero.",
  },
  "comprador-acepta": {
    de: "comprador",
    accion: "Aceptó la contraoferta",
    mensaje: "De acuerdo con el nuevo valor.",
  },
  "comprador-retira": {
    de: "comprador",
    accion: "Pidió retirar la oferta",
    mensaje: "Por ahora no voy a continuar.",
  },
  "comprador-firma": {
    de: "comprador",
    accion: "Firmó la promesa y pagó el 10 %",
    mensaje: "",
  },
  "vendedor-firma": {
    de: "vendedor",
    accion: "Firmó la promesa",
    mensaje: "",
  },
  apartado: { de: "comprador", accion: "Pagó el apartado (1 %)", mensaje: "" },
  saldo: { de: "comprador", accion: "Pagó el saldo (89 %)", mensaje: "" },
  "comprador-otra-fecha": {
    de: "comprador",
    accion: "Pidió otra fecha para la notaría",
    mensaje: "Ese día no puedo asistir.",
  },
  "vendedor-otra-fecha": {
    de: "vendedor",
    accion: "Pidió otra fecha para la notaría",
    mensaje: "Ese día estoy fuera de la ciudad.",
  },
} as const

export const DOCUMENTOS_OFERTA = {
  promesa: "Promesa de compraventa",
  promesaFirmada: "Promesa firmada por las dos partes",
  escritura: "Escritura firmada en la notaría",
}

export const FORMAS_PAGO = {
  contado: "De contado",
  credito: "Con crédito",
  mixto: "Mixto",
}

/** Las ofertas guardadas antes no traen lo que envió el comprador. */
export function completa(o: Oferta) {
  const pago = o.pago ?? (o.valor > 400e6 ? "credito" : "contado")
  return {
    ...o,
    pago,
    financia: o.financia ?? (pago === "contado" ? undefined : o.valor * 0.7),
    escrituras: o.escrituras ?? "En 60 días",
  }
}

/** Precio acordado: la contraoferta, si la hubo. */
export const acordado = (o: Oferta) =>
  o.contra?.revisada ? o.contra.valor : o.valor

/** Quién tiene el siguiente paso. */
export function turno(o: Oferta) {
  const equipo = (texto: string) => ({ serrano: true, texto })
  const espera = (texto: string) => ({ serrano: false, texto })
  if (o.cierre) return espera("Oferta cerrada")
  if (o.respuesta) {
    const { de } = RESPUESTAS[o.respuesta.tipo]
    return o.respuesta.correccion
      ? espera(`El ${de} debe aclarar su respuesta`)
      : equipo(`Falta revisar la respuesta del ${de}`)
  }
  if (o.etapa === 0)
    return o.correccion
      ? espera("El comprador debe corregir la oferta")
      : equipo("Falta revisar la oferta")
  if (o.etapa === 1) {
    if (!o.contra) return espera("El vendedor decide la oferta")
    if (o.contra.revisada) return espera("El comprador decide la contraoferta")
    return o.contra.correccion
      ? espera("El vendedor debe corregir la contraoferta")
      : equipo("Falta revisar la contraoferta")
  }
  if (o.etapa === 2) return espera("Pago pendiente: el comprador")
  if (o.etapa === 3)
    return o.promesaEnviada
      ? espera("Firmas pendientes de la promesa")
      : equipo("Falta enviar la promesa")
  if (!o.cita) return equipo("Falta programar la notaría")
  return o.saldoPagado
    ? equipo("Falta registrar las escrituras")
    : espera("Falta el pago del saldo")
}

/** Los mismos estados, de una palabra, que ve el cliente en su plataforma. */
export const ESTADOS_OFERTA = {
  Enviada: "brand",
  Contraoferta: "info",
  Aceptada: "success",
  Vendida: "success",
  Rechazada: "secondary",
  Retirada: "secondary",
  Vencida: "secondary",
} as const

export function estadoDe(o: Oferta) {
  const texto: keyof typeof ESTADOS_OFERTA =
    o.cierre === "Entregada"
      ? "Vendida"
      : (o.cierre ??
        (o.etapa >= 2
          ? "Aceptada"
          : o.contra?.revisada
            ? "Contraoferta"
            : "Enviada"))
  return { texto, variante: ESTADOS_OFERTA[texto] }
}

export const textoEtapa = (etapa: number) =>
  `Etapa ${etapa + 1} de 5 · ${ETAPAS_OFERTA[etapa]}`

export function diferencia(valor: number, precio: number) {
  const pct = Math.round((valor / precio - 1) * 1000) / 10
  if (pct === 0) return "igual al precio"
  return `${Math.abs(pct).toLocaleString("es-CO")} % ${pct < 0 ? "menos" : "más"}`
}

/** "29 de diciembre de 2026, 10:00 a. m., Notaría Segunda". */
export const textoCita = (c: NonNullable<Oferta["cita"]>) =>
  `${new Date(`${c.fecha}T00:00`).toLocaleDateString("es-CO", { dateStyle: "long" })}, ${horaCorta(c.hora)}, ${c.notaria}`

type Anotacion = {
  accion: string
  campo?: string
  antes?: string
  despues?: string
  motivo?: string
}

/** Guarda el cambio, lo anota y pone al día el inmueble. */
export function guardarOferta(
  o: Oferta,
  cambio: Partial<Oferta>,
  quien: string,
  { accion, ...dato }: Anotacion
) {
  const guardado = reemplazar(ofertas, {
    ...o,
    ...cambio,
    historial: [
      ...(o.historial ?? []),
      { fecha: new Date().toISOString(), quien, texto: accion, ...dato },
    ],
  })
  const inmueble = inmuebles.leer().find((i) => i.titulo === o.inmueble)
  if (inmueble) guardarInmueble(inmueble)
  return guardado
}

/** Al aceptar una, las demás del mismo inmueble se cierran. */
export function cerrarLasDemas(o: Oferta, quien: string) {
  for (const otra of ofertas.leer())
    if (otra.id !== o.id && otra.inmueble === o.inmueble && !otra.cierre)
      guardarOferta(otra, { cierre: "Rechazada" }, quien, {
        accion: "Cerró la oferta",
        campo: "Motivo del cierre",
        despues: `Se aceptó la oferta de ${o.comprador}`,
      })
}
