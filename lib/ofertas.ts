/* El flujo de ofertas, con las mismas etapas que ve el cliente en su
   plataforma, más lo que le toca a Serrano en cada una. */
import { ETAPAS_OFERTA, ofertas, reemplazar, type Oferta } from "@/lib/casos"
import { guardarInmueble, inmuebles } from "@/lib/inmuebles"
import { horaCorta } from "@/lib/sesiones"

export const PARTES = [
  {
    comprador: "Envía su oferta: monto, forma de pago y plazo de escrituras.",
    vendedor: "Recibe el aviso con la oferta y los datos del comprador.",
    serrano: "Verifica la oferta y avisa al vendedor.",
  },
  {
    comprador: "Espera la respuesta. Si hay contraoferta, la acepta o no.",
    vendedor: "Decide si acepta, contraoferta o rechaza.",
    serrano: "Acompaña la negociación y registra las respuestas.",
  },
  {
    comprador: "Paga el 1 % del valor acordado.",
    vendedor: "Espera el apartado. Al llegar, el inmueble sale de la venta.",
    serrano: "Hace seguimiento al pago. La pasarela lo confirma.",
  },
  {
    comprador: "Firma la promesa de forma digital y paga el 10 %.",
    vendedor: "Firma la promesa de compraventa de forma digital.",
    serrano: "Prepara la promesa, la envía y registra las firmas.",
  },
  {
    comprador: "Paga el saldo (89 %) y firma las escrituras en la notaría.",
    vendedor: "Firma las escrituras, recibe el saldo y entrega el inmueble.",
    serrano: "Coordina la cita en la notaría y la entrega.",
  },
]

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
export const acordado = (o: Oferta) => o.contra?.valor ?? o.valor

/** Quién tiene el siguiente paso. */
export function turno(o: Oferta) {
  const equipo = (texto: string) => ({ serrano: true, texto })
  const espera = (texto: string) => ({ serrano: false, texto })
  if (o.cierre) return espera("Oferta cerrada")
  if (o.etapa === 0) return equipo("Falta avisar al vendedor")
  if (o.etapa === 1)
    return o.contra
      ? espera("El comprador decide la contraoferta")
      : espera("El vendedor decide la oferta")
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

export function estadoDe(o: Oferta) {
  if (o.cierre === "Entregada")
    return { texto: "Vendida", variante: "success" } as const
  if (o.cierre) return { texto: o.cierre, variante: "secondary" } as const
  if (o.etapa >= 2) return { texto: "Aceptada", variante: "success" } as const
  if (o.contra) return { texto: "Contraoferta", variante: "info" } as const
  return o.etapa === 1
    ? ({ texto: "En revisión", variante: "info" } as const)
    : ({ texto: "Enviada", variante: "brand" } as const)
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
}

/** Guarda el cambio, lo anota y pone al día el inmueble. */
export function guardarOferta(
  o: Oferta,
  cambio: Partial<Oferta>,
  quien: string,
  { accion, ...dato }: Anotacion
) {
  reemplazar(ofertas, {
    ...o,
    ...cambio,
    historial: [
      ...(o.historial ?? []),
      { fecha: new Date().toISOString(), quien, texto: accion, ...dato },
    ],
  })
  const inmueble = inmuebles.leer().find((i) => i.titulo === o.inmueble)
  if (inmueble) guardarInmueble(inmueble)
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
