/* El flujo de ofertas, con las mismas etapas que ve el cliente. Comprador y
   vendedor deciden desde su cuenta; Serrano acompaña y valida el cierre. */
import {
  ETAPAS_OFERTA,
  ofertas,
  reemplazar,
  type Oferta,
  type Parte,
} from "@/lib/casos"
import {
  COMISIONES_INICIALES,
  configuracion,
  GASTOS_INICIALES,
  habiles,
  PLAZOS_INICIALES,
} from "@/lib/configuracion"
import { guardarInmueble, inmuebles } from "@/lib/inmuebles"
import { horaCorta } from "@/lib/sesiones"

/** Los gastos y plazos de una oferta: al aceptarla quedan fijos. */
export function condicionesDe(o: Oferta) {
  if (o.condiciones) return o.condiciones
  /* Las de ejemplo ya venían aceptadas con los valores iniciales. */
  if (o.etapa >= 2)
    return {
      gastos: GASTOS_INICIALES,
      iva: COMISIONES_INICIALES.iva,
      plazos: PLAZOS_INICIALES,
    }
  const { gastos, comisiones, plazos } = configuracion.leer()
  return { gastos, iva: comisiones.iva, plazos }
}
export const plazoDe = (o: Oferta, clave: "apartado" | "promesa" | "saldo") =>
  habiles(condicionesDe(o).plazos[clave][0])
/** Lo que tiene el equipo para responder. */
export const plazoEquipo = () => habiles(configuracion.leer().plazos.asesor[0])

/** Qué hace cada parte en cada etapa. */
export const partesDe = (o: Oferta) => [
  {
    comprador: "Envía su oferta: monto, forma de pago y plazo de escrituras.",
    vendedor: "La recibe al instante en su cuenta.",
    serrano: "Das soporte. No tienes que aprobarla.",
  },
  {
    comprador: "Espera la respuesta. Puede aceptar o contraofertar.",
    vendedor: "Decide si acepta, contraoferta o rechaza.",
    serrano:
      "Le recuerdas y, si te respondió por fuera, lo registras en su nombre.",
  },
  {
    comprador: `Paga el 1 % por la pasarela en ${plazoDe(o, "apartado")}.`,
    vendedor: "Espera el apartado. Al llegar, el inmueble sale de la venta.",
    serrano: "Le recuerdas el pago. La pasarela lo confirma sola.",
  },
  {
    comprador: `Firma la promesa y paga el 10 % en ${plazoDe(o, "promesa")}.`,
    vendedor: `Firma la promesa de forma digital en ${plazoDe(o, "promesa")}.`,
    serrano: "Acompañas las firmas. La promesa se genera sola.",
  },
  {
    comprador: "Acepta los costos, paga su saldo y firma en la notaría.",
    vendedor: "Acepta los costos, firma las escrituras y entrega.",
    serrano:
      "Validas la liquidación, coordinas la notaría y confirmas el desembolso del crédito.",
  },
]

const ETAPAS_PROYECTO = [
  "Oferta enviada",
  "Revisión",
  "Separación",
  "Contrato de la unidad",
  "Cuotas y entrega",
]
export const etapasDe = (o: Oferta): readonly string[] =>
  o.proyecto ? ETAPAS_PROYECTO : ETAPAS_OFERTA

export const FORMAS_PAGO = {
  contado: "De contado",
  credito: "Con crédito",
  mixto: "Mixta: crédito y recursos propios",
}

/** Cada parte puede contraofertar hasta 3 veces. */
export const MAX_CONTRAS = 3
export const otraParte = (p: Parte): Parte =>
  p === "vendedor" ? "comprador" : "vendedor"
export const sobreLaMesa = (o: Oferta) => o.contras?.at(-1)
export const rondas = (o: Oferta, de: Parte) =>
  (o.contras ?? []).filter((c) => c.de === de).length
/** Con la tercera de una parte, la otra solo acepta o rechaza. */
export const puedeContraofertar = (o: Oferta, de: Parte) =>
  rondas(o, de) < MAX_CONTRAS && rondas(o, otraParte(de)) < MAX_CONTRAS

/** Quién decide: siempre quien no propuso lo último. */
export const decide = (o: Oferta): Parte =>
  otraParte(sobreLaMesa(o)?.de ?? "comprador")

/** Precio acordado: el de la última propuesta. */
export const acordado = (o: Oferta) => sobreLaMesa(o)?.valor ?? o.valor

/** Las condiciones de la última propuesta, sin datos por llenar. */
export function completa(o: Oferta) {
  const c = sobreLaMesa(o)
  const pago = c?.pago ?? o.pago ?? "contado"
  return {
    ...o,
    pago,
    financia:
      pago === "contado"
        ? undefined
        : (o.financia ?? Math.round(acordado(o) * 0.7)),
    escrituras: c?.escrituras ?? o.escrituras ?? "En 60 días",
  }
}

/** Los tres pagos de la compra. */
export function pagosDe(o: Oferta) {
  const v = acordado(o)
  const vendida = o.cierre === "Vendida"
  if (o.proyecto) {
    const separacion = 5_000_000
    const inicial = Math.round(v * 0.3) - separacion
    return [
      { nombre: "Separación", valor: separacion, pagado: o.etapa > 2 },
      { nombre: "Cuotas (30 %)", valor: inicial, pagado: !!o.liquidacion },
      {
        nombre: "Saldo (70 %)",
        valor: v - separacion - inicial,
        pagado: !!o.saldoPagado || vendida,
      },
    ]
  }
  const uno = Math.round(v * 0.01)
  const diez = Math.round(v * 0.1)
  return [
    { nombre: "Apartado (1 %)", valor: uno, pagado: o.etapa > 2 },
    {
      nombre: "Promesa (10 %)",
      valor: diez,
      pagado: o.etapa > 3 || !!o.promesaPagada,
    },
    {
      nombre: "Saldo (89 %)",
      valor: v - uno - diez,
      pagado: !!o.saldoPagado || vendida,
    },
  ]
}

/** Quién tiene el siguiente paso. */
export function turno(o: Oferta) {
  const equipo = (texto: string) => ({ serrano: true, texto })
  const espera = (texto: string) => ({ serrano: false, texto })
  if (o.cierre) return espera("Oferta cerrada")
  if (o.desistimiento)
    return equipo(
      o.desistimiento.estado === "Área legal"
        ? "Falta la decisión del área legal"
        : "Desistimiento por revisar"
    )
  if (o.espera) return espera("Espera a que se pague el 1 % de otra oferta")
  if (o.etapa < 2)
    return espera(
      sobreLaMesa(o)
        ? `El ${decide(o)} decide la contraoferta`
        : "El vendedor decide la oferta"
    )
  if (o.etapa === 2)
    return espera(
      o.proyecto
        ? "Falta pagar la separación"
        : "Falta que el comprador pague el 1 %"
    )
  if (o.etapa === 3) {
    const { comprador, vendedor } = o.firmas ?? {}
    if (!vendedor && comprador) return espera("Falta la firma del vendedor")
    if (!comprador && vendedor) return espera("Falta la firma del comprador")
    if (!comprador) return espera("Faltan las firmas")
    return espera("Falta el pago del 10 %")
  }
  const l = o.liquidacion
  if (!l) return espera("El comprador paga sus cuotas")
  if (l.comentario) return equipo("Pidieron un ajuste en los costos")
  if (l.estado === "Por validar") return equipo("Falta validar los costos")
  if (l.estado === "Por aceptar") {
    const falta = (["comprador", "vendedor"] as const).filter(
      (p) => !l.acepta?.[p]
    )
    return espera(`Falta que acepte los costos el ${falta.join(" y el ")}`)
  }
  if (!o.cita) return equipo("Falta programar la notaría")
  if (!o.saldoPagado) return espera("Falta que el comprador pague su saldo")
  if (!o.escriturasFirmadas) return equipo("Falta confirmar las escrituras")
  if (o.registro === "Devuelto")
    return equipo("El registro devolvió el trámite")
  if (o.registro !== "Registrada")
    return espera("En registro: falta el certificado a nombre del comprador")
  if (completa(o).financia && !o.desembolsado)
    return equipo("Falta confirmar el desembolso")
  return espera("La fiduciaria gira el dinero y se entrega con acta")
}

/** Los mismos estados, cortos, que ve el cliente en su cuenta. */
export const ESTADOS_OFERTA = {
  Enviada: "brand",
  Contraoferta: "info",
  "En espera": "secondary",
  Aceptada: "success",
  Apartado: "success",
  Costos: "info",
  Escrituras: "brand",
  Registro: "brand",
  Desistimiento: "info",
  Vendida: "success",
  Rechazada: "secondary",
  Retirada: "secondary",
  Vencida: "secondary",
  Desistida: "secondary",
} as const

export function estadoDe(o: Oferta) {
  const texto: keyof typeof ESTADOS_OFERTA =
    o.cierre ??
    (o.desistimiento
      ? "Desistimiento"
      : o.espera
        ? "En espera"
        : o.etapa < 2
          ? sobreLaMesa(o)
            ? "Contraoferta"
            : "Enviada"
          : o.etapa === 2
            ? "Aceptada"
            : o.etapa === 3 || !o.liquidacion
              ? "Apartado"
              : o.escriturasFirmadas
                ? "Registro"
                : o.liquidacion.estado === "Aceptada"
                  ? "Escrituras"
                  : "Costos")
  return { texto, variante: ESTADOS_OFERTA[texto] }
}

export function diferencia(valor: number, precio: number) {
  const pct = Math.round((valor / precio - 1) * 1000) / 10
  if (pct === 0) return "igual al precio"
  return `${Math.abs(pct).toLocaleString("es-CO")} % ${pct < 0 ? "menos" : "más"}`
}

/** "29 de diciembre de 2026, 10:00 a. m., Notaría Segunda". */
export const textoCita = (c: NonNullable<Oferta["cita"]>) =>
  `${new Date(`${c.fecha}T00:00`).toLocaleDateString("es-CO", { dateStyle: "long" })}, ${horaCorta(c.hora)}, ${c.notaria}`

export type Anotacion = {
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

const PLATAFORMA = "Plataforma"
const lasDemas = (o: Oferta) =>
  ofertas
    .leer()
    .filter((x) => x.id !== o.id && x.inmueble === o.inmueble && !x.cierre)

/** Solo hay una aceptada a la vez: las demás esperan a que se pague el 1 %. */
export function aceptar(o: Oferta, quien: string, dato: Anotacion) {
  const condiciones = condicionesDe(o)
  if (!guardarOferta(o, { etapa: 2, condiciones }, quien, dato)) return false
  for (const x of lasDemas(o))
    guardarOferta(x, { espera: true }, PLATAFORMA, {
      accion: "Quedó en espera",
      campo: "Motivo",
      despues: `Se aceptó la oferta de ${o.comprador}`,
    })
  return true
}

/** Pagado el apartado, el inmueble sale de la venta y las demás se cierran. */
export function rechazarEnEspera(o: Oferta) {
  for (const x of lasDemas(o))
    guardarOferta(x, { cierre: "Rechazada", espera: undefined }, PLATAFORMA, {
      accion: "Cerró la oferta",
      campo: "Motivo",
      despues: "Otra persona apartó el inmueble",
    })
}

/** Se cayó la aceptación: las que esperaban vuelven a estar activas. */
export function reactivarEnEspera(o: Oferta) {
  for (const x of lasDemas(o))
    if (x.espera)
      guardarOferta(x, { espera: undefined }, PLATAFORMA, {
        accion: "Volvió a estar activa",
        campo: "Motivo",
        despues: `La oferta de ${o.comprador} no siguió`,
      })
}

export const enEspera = (o: Oferta) => lasDemas(o).length
