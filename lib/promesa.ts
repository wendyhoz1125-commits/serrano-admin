/* La promesa, o el contrato de la unidad en un proyecto: la llena la plataforma
   con lo acordado. */
import type { Oferta } from "@/lib/casos"
import { enPesos } from "@/lib/contrato"
import { pesos } from "@/lib/inmuebles"
import { acordado, completa, FORMAS_PAGO, pagosDe } from "@/lib/ofertas"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const escapar = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

export function promesaDe(base: Oferta) {
  const o = completa(base)
  const valor = acordado(o)
  const asesor = usuarios.leer().find((u) => u.id === o.asesor)
  const fecha = new Date().toLocaleDateString("es-CO", { dateStyle: "long" })
  const forma =
    FORMAS_PAGO[o.pago].toLowerCase() +
    (o.financia ? `, financiando ${pesos(o.financia)}` : "")

  return [
    `<h1>${o.proyecto ? "CONTRATO DE LA UNIDAD" : "PROMESA DE COMPRAVENTA"}</h1>`,
    `<p>En ${escapar(o.ciudad)}, el ${fecha}, entre <b>${escapar(o.vendedor)}</b>, en adelante el vendedor, y <b>${escapar(o.comprador)}</b>, en adelante el comprador, se celebra esta promesa sobre el inmueble <b>${escapar(o.inmueble)}</b>.</p>`,
    "<h2>1. Objeto</h2>",
    "<p>El vendedor promete vender y el comprador promete comprar el inmueble, libre de embargos y al día en impuestos y administración.</p>",
    "<h2>2. Precio</h2>",
    `<p>El precio es de <b>${pesos(valor)}</b> (${enPesos(valor)}). Forma de pago: ${forma}.</p>`,
    "<h2>3. Pagos</h2>",
    `<ul>${pagosDe(o)
      .map((p) => `<li>${p.nombre}: ${pesos(p.valor)}.</li>`)
      .join("")}</ul>`,
    "<h2>4. Escrituras</h2>",
    o.proyecto
      ? "<p>Las escrituras se firman cuando la obra esté terminada, en la fecha que informe la constructora.</p>"
      : `<p>Las escrituras se firman en notaría ${o.escrituras.toLowerCase()}, contados desde la firma de esta promesa.</p>`,
    ...(o.financia
      ? [
          "<p>La compra queda sujeta a la aprobación del crédito del comprador.</p>",
        ]
      : []),
    `<p>Asesor a cargo: ${escapar(asesor ? nombreCompleto(asesor) : "Sin asignar")}.</p>`,
  ].join("")
}
