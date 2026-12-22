/* Las cuentas del cierre: quién paga qué y qué se devuelve si alguien desiste.
   Los porcentajes salen de Configuración. */
import type { Desistimiento, Oferta } from "@/lib/casos"
import { COMISIONES_INICIALES } from "@/lib/configuracion"
import { inmuebles, pesos } from "@/lib/inmuebles"
import { acordado, completa, condicionesDe, pagosDe } from "@/lib/ofertas"
import { proyectos } from "@/lib/proyectos"

/** La comisión del contrato con el que se publicó. */
const comisionDe = (o: Oferta) =>
  o.proyecto
    ? (proyectos.leer().find((p) => o.inmueble.startsWith(p.nombre))
        ?.comision ?? COMISIONES_INICIALES.constructora.urbano)
    : (inmuebles.leer().find((i) => i.titulo === o.inmueble)?.comision ??
      COMISIONES_INICIALES.propietario.urbano)

export function cuentas(base: Oferta) {
  const o = completa(base)
  const v = acordado(o)
  const parte = (n: number) => Math.round(v * n)
  const { gastos, iva: tasaIva } = condicionesDe(o)
  const tasa = o.liquidacion?.comision ?? comisionDe(o)
  const saldo = pagosDe(o)[2].valor
  const credito = Math.min(o.financia ?? 0, saldo)
  const comision = parte(tasa)
  const iva = Math.round(comision * tasaIva)
  const notaria = parte(gastos.notaria)
  const impuesto = parte(gastos.impuesto + gastos.registro)
  const retencion = parte(gastos.retencion)
  const hipoteca = o.liquidacion?.hipoteca ?? 0
  return {
    tasa,
    tasaIva,
    gastos,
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
  pagosDe(o).reduce((s, p) => s + (p.pagado ? p.valor : (p.abonado ?? 0)), 0)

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
