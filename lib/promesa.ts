/* La minuta de la promesa, ya llena con los datos de la oferta. */
import type { Oferta } from "@/lib/casos"
import { enPesos } from "@/lib/contrato"
import { pesos } from "@/lib/inmuebles"
import { acordado, completa, FORMAS_PAGO } from "@/lib/ofertas"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const escapar = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

export function promesaDe(base: Oferta) {
  const o = completa(base)
  const valor = acordado(o)
  const parte = (p: number) => Math.round(valor * p)
  const asesor = usuarios.leer().find((u) => u.id === o.asesor)
  const fecha = new Date().toLocaleDateString("es-CO", { dateStyle: "long" })
  const forma =
    FORMAS_PAGO[o.pago].toLowerCase() +
    (o.financia ? `, financiando ${pesos(o.financia)}` : "")

  return [
    "<h1>PROMESA DE COMPRAVENTA</h1>",
    `<p>En ${escapar(o.ciudad)}, el ${fecha}, entre <b>${escapar(o.vendedor)}</b>, en adelante el vendedor, y <b>${escapar(o.comprador)}</b>, en adelante el comprador, se celebra esta promesa sobre el inmueble <b>${escapar(o.inmueble)}</b>.</p>`,
    "<h2>1. Objeto</h2>",
    "<p>El vendedor promete vender y el comprador promete comprar el inmueble, libre de embargos y al día en impuestos y administración.</p>",
    "<h2>2. Precio</h2>",
    `<p>El precio es de <b>${pesos(valor)}</b> (${enPesos(valor)}). Forma de pago: ${forma}.</p>`,
    "<h2>3. Pagos</h2>",
    `<ul><li>Apartado (1 %): ${pesos(parte(0.01))}.</li><li>Con la firma de esta promesa (10 %): ${pesos(parte(0.1))}.</li><li>Saldo antes de las escrituras (89 %): ${pesos(valor - parte(0.01) - parte(0.1))}.</li></ul>`,
    "<h2>4. Escrituras</h2>",
    `<p>Las escrituras se firman en notaría ${o.escrituras.toLowerCase()}, contados desde la firma de esta promesa.</p>`,
    `<p>Asesor a cargo: ${escapar(asesor ? nombreCompleto(asesor) : "Sin asignar")}.</p>`,
  ].join("")
}
