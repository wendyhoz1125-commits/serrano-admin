/* Las cuentas del cierre: quién paga qué y qué se devuelve si alguien desiste.
   Notaría, impuesto y registro son valores de ejemplo hasta que los confirme el
   abogado; en el servidor saldrán de Configuración. */
import type { Desistimiento, Oferta } from "@/lib/casos"
import { pesos } from "@/lib/inmuebles"
import { acordado, completa, pagosDe } from "@/lib/ofertas"

export const COMISION = { propietario: 0.05, constructora: 0.0333 }
export const IVA = 0.19
/** De cada parte. */
export const NOTARIA = 0.0027
export const IMPUESTO_REGISTRO = 0.0217
export const RETENCION = 0.01

/** 0.0027 → «0,27 %». */
export const pct = (n: number) =>
  `${(n * 100).toLocaleString("es-CO", { maximumFractionDigits: 2 })} %`

export function cuentas(base: Oferta) {
  const o = completa(base)
  const v = acordado(o)
  const parte = (n: number) => Math.round(v * n)
  const tasa =
    o.liquidacion?.comision ??
    (o.proyecto ? COMISION.constructora : COMISION.propietario)
  const saldo = pagosDe(o)[2].valor
  const credito = Math.min(o.financia ?? 0, saldo)
  const comision = parte(tasa)
  const iva = Math.round(comision * IVA)
  const notaria = parte(NOTARIA)
  const impuesto = parte(IMPUESTO_REGISTRO)
  const retencion = parte(RETENCION)
  const hipoteca = o.liquidacion?.hipoteca ?? 0
  return {
    tasa,
    saldo,
    credito,
    comision,
    iva,
    notaria,
    impuesto,
    retencion,
    hipoteca,
    /** Lo que paga el comprador por la pasarela antes de la firma. */
    propio: saldo - credito + notaria + impuesto,
    /** Lo que recibe el vendedor. */
    giro: v - comision - iva - notaria - retencion - hipoteca,
    /** Lo guardado en la fiduciaria no alcanza para la comisión. */
    falta: Math.max(0, comision + iva - (v - credito)),
  }
}

export const CAUSAS_AJENAS = [
  "Crédito negado",
  "Problema legal del inmueble",
  "Documento falso",
]

export const pagado = (o: Oferta) =>
  pagosDe(o).reduce((s, p) => s + (p.pagado ? p.valor : 0), 0)

/** `devuelve` sin dato: todavía no hay regla y lo define el equipo. */
export function resultado(
  o: Oferta,
  d: Pick<Desistimiento, "de" | "ajena">
): { texto: string; devuelve?: number } {
  const total = pagado(o)
  if (!total) return { texto: "Se cierra sin costo", devuelve: 0 }
  if (d.ajena)
    return { texto: "Se devuelve todo al comprador", devuelve: total }
  if (o.proyecto)
    return {
      texto: "Según el contrato del proyecto: revisa cuánto se devuelve",
    }
  if (o.etapa > 3 || o.promesaPagada)
    return {
      texto: "La regla del 10 % está por definir: revisa cuánto se devuelve",
    }
  return d.de === "comprador"
    ? { texto: `El comprador pierde el 1 % (${pesos(total)})`, devuelve: 0 }
    : { texto: "Se devuelve completo al comprador", devuelve: total }
}
