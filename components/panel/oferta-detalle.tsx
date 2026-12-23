"use client"

/* Una oferta: qué se propuso, en qué etapa va y el paso que sigue. Las partes
   deciden desde su cuenta; Serrano da soporte y valida el cierre. */
import { History } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { DocumentosOferta } from "@/components/panel/oferta-documentos"
import { PasoOferta } from "@/components/panel/oferta-paso"
import { VentanaOferta, type Ventana } from "@/components/panel/oferta-ventanas"
import { PageHead } from "@/components/panel/page-head"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog } from "@/components/ui/dialog"
import { Tip } from "@/components/ui/tooltip"
import { alcanza, type Oferta } from "@/lib/casos"
import { cuentas, resultado } from "@/lib/cierre"
import { pct } from "@/lib/configuracion"
import { inmuebles, pesos } from "@/lib/inmuebles"
import {
  acordado,
  completa,
  diferencia,
  estadoDe,
  haceDias,
  etapasDe,
  FORMAS_PAGO,
  MAX_CONTRAS,
  pagosDe,
  partesDe,
  planDe,
  rondas,
  textoCita,
} from "@/lib/ofertas"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

const ROLES = [
  ["comprador", "Comprador"],
  ["vendedor", "Vendedor"],
  ["serrano", "Serrano (tú)"],
] as const

function Filas({ filas }: { filas: (readonly [string, string])[] }) {
  return (
    <dl className="flex flex-col">
      {filas.map(([k, v]) => (
        <div
          key={k}
          className="flex justify-between gap-4 border-t border-border py-2.5 first:border-t-0"
        >
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-right font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function Etapas({ o }: { o: Oferta }) {
  const actual = o.cierre === "Vendida" ? 5 : o.etapa
  return (
    <Card className="gap-4 p-5">
      <h2 className="text-[22px]">
        {o.cierre
          ? "Etapas"
          : `Etapa ${o.etapa + 1} de 5 · ${etapasDe(o)[o.etapa]}`}
      </h2>
      <ol className="flex flex-col">
        {etapasDe(o).map((nombre, k) => {
          const hecho = k < actual
          const enCurso = k === actual && !o.cierre
          const partes = ROLES.map(([rol, quien]) => (
            <span key={rol} className="block">
              <b className="text-foreground">{quien}:</b> {partesDe(o)[k][rol]}
            </span>
          ))
          return (
            <li
              key={nombre}
              aria-current={enCurso ? "step" : undefined}
              className="flex gap-3.5 pb-5 last:pb-0"
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-border font-bold",
                  hecho && "border-success bg-success text-background",
                  enCurso && "border-primary bg-primary text-primary-foreground"
                )}
              >
                {hecho ? "✓" : k + 1}
              </span>
              <div className="min-w-0 text-muted-foreground">
                <b className="block text-foreground">{nombre}</b>
                {enCurso ? (
                  partes
                ) : (
                  <details>
                    <summary className="w-fit cursor-pointer underline underline-offset-4">
                      Qué hace cada parte
                    </summary>
                    {partes}
                  </details>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

/** Las cuotas de una unidad: lo pagado, la mora y los avisos. */
function PlanUnidad({ o }: { o: Oferta }) {
  const p = planDe(o)
  const mora = p.mora
  const limite = p.avisos.at(-1)
  return (
    <Card className="gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]">Cuotas de la unidad</h2>
        {o.etapa > 3 && !o.cierre && (
          <Badge variant={mora === undefined ? "success" : "destructive"}>
            {mora === undefined ? "Al día" : "En mora"}
          </Badge>
        )}
      </div>
      <Filas
        filas={[
          ["Separación", pesos(p.separacion)],
          ["Cuota inicial", pesos(p.separacion + p.enCuotas)],
          ["Valor de cada cuota", pesos(p.valor)],
          ["Cuotas pagadas", `${p.pagadas} de ${p.total}`],
          ["Abonado en cuotas", pesos(p.abonado)],
          ["Saldo al recibir", pesos(p.saldo)],
        ]}
      />
      {mora !== undefined && (
        <>
          <h3 className="text-[19px]">
            Cuota {p.pagadas + 1}: venció {haceDias(mora)}
          </h3>
          <Filas
            filas={p.avisos.map((d) => [
              d === 0 ? "Al vencer" : `A los ${d} días`,
              d === limite
                ? mora >= d
                  ? "Nuevo plan o cierre"
                  : "Después: nuevo plan o cierre"
                : mora >= d
                  ? "Aviso enviado"
                  : "Aviso pendiente",
            ])}
          />
        </>
      )}
    </Card>
  )
}

function LiquidacionCostos({ o }: { o: Oferta }) {
  const l = o.liquidacion
  if (!l) return null
  const c = cuentas(o)
  return (
    <Card className="gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]">Liquidación de costos</h2>
        <Badge variant={l.estado === "Aceptada" ? "success" : "info"}>
          {l.estado}
        </Badge>
      </div>
      <p className="text-muted-foreground">
        Versión {l.version}
        {l.nota && ` · ${l.nota}`}
      </p>
      {l.comentario && (
        <p>
          <b>{o[l.comentario.de]}:</b> “{l.comentario.texto}”
        </p>
      )}
      <h3 className="text-[19px]">Paga el comprador</h3>
      <Filas
        filas={[
          ["Saldo del precio", pesos(c.saldo)],
          ...(c.credito
            ? ([["Lo gira el banco", `− ${pesos(c.credito)}`]] as const)
            : []),
        ]}
      />
      <h4 className="font-semibold">Gastos agregados</h4>
      <Filas
        filas={[
          [`Notaría (${pct(c.gastos.notaria)})`, pesos(c.notaria)],
          [
            `Impuesto y registro (${pct(c.gastos.impuesto + c.gastos.registro)})`,
            pesos(c.impuesto),
          ],
        ]}
      />
      <Filas filas={[["Total antes de la firma", pesos(c.propio)]]} />
      <h3 className="text-[19px]">Se le descuenta al vendedor</h3>
      <Filas
        filas={[
          [`Comisión de Serrano (${pct(c.tasa)})`, pesos(c.comision)],
          [`IVA de la comisión (${pct(c.tasaIva)})`, pesos(c.iva)],
        ]}
      />
      <h4 className="font-semibold">Gastos agregados</h4>
      <Filas
        filas={[
          [`Notaría (${pct(c.gastos.notaria)})`, pesos(c.notaria)],
          [
            `Retención en la fuente (${pct(c.gastos.retencion)})`,
            pesos(c.retencion),
          ],
        ]}
      />
      <Filas
        filas={[
          ["Pago de la hipoteca", c.hipoteca ? pesos(c.hipoteca) : "No aplica"],
          ["Recibe el vendedor", pesos(c.giro)],
        ]}
      />
      {c.falta > 0 && (
        <p>
          Lo guardado no cubre la comisión: el vendedor paga {pesos(c.falta)} de
          diferencia.
        </p>
      )}
      <h3 className="text-[19px]">Aceptación</h3>
      <Filas
        filas={[
          ["Asesor", l.estado === "Por validar" ? "Falta" : "Validada"],
          [o.comprador, l.acepta?.comprador ? "Aceptó" : "Falta"],
          [o.vendedor, l.acepta?.vendedor ? "Aceptó" : "Falta"],
        ]}
      />
      <p className="text-sm text-muted-foreground">
        Notaría, impuesto y registro son valores de ejemplo hasta que los
        confirme el abogado.
      </p>
    </Card>
  )
}

export function OfertaDetalle({ o: base }: { o: Oferta }) {
  const o = completa(base)
  const { usuario, puede } = useSesion()
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const asesor = usuarios.useValor().find((u) => u.id === o.asesor)
  /* La unidad de un proyecto no tiene ficha propia. */
  const inmueble = inmuebles.useValor().find((i) => i.titulo === o.inmueble)
  const [aviso, setAviso] = useState("")
  const [ventana, setVentana] = useState<Ventana>()

  const cierra = puede("actualizar-la-etapa-del-cierre")
  const responde = alcanza(usuario?.id, puede)(
    "responder-cualquier-oferta",
    "responder-solo-sus-ofertas"
  )(o)
  const estado = estadoDe(o)
  const d = o.desistimiento
  const firmas = o.firmas ?? {}

  return (
    <>
      <Volver href={`/ofertas?inmueble=${encodeURIComponent(o.inmueble)}`} />
      <PageHead
        title={o.inmueble}
        subtitle={`${o.ciudad} · oferta de ${o.comprador}${o.cuando ? ` · ${o.cuando}` : ""}`}
        actions={
          <>
            {o.pagoFallido && (
              <Badge variant="destructive">Pago rechazado</Badge>
            )}
            <Badge variant={estado.variante}>{estado.texto}</Badge>
            <Tip label="Trazabilidad">
              <Link
                href={`/ofertas/trazabilidad?id=${o.id}`}
                aria-label="Trazabilidad"
                className={buttonVariants({
                  variant: "outline",
                  size: "icon-sm",
                })}
              >
                <History aria-hidden />
              </Link>
            </Tip>
          </>
        }
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          {d && (
            <Card className="gap-3 border-l-[6px] border-primary p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[22px]">Desistimiento</h2>
                <Badge variant={o.cierre ? "secondary" : "info"}>
                  {o.cierre ? "Cerrado" : d.estado}
                </Badge>
              </div>
              <Filas
                filas={[
                  ["Quién desiste", `${o[d.de]}, ${d.de}`],
                  ["Motivo", d.motivo],
                  ["Tipo", d.ajena ? "Causa ajena" : "Decisión propia"],
                  [
                    "Resultado",
                    o.cierre && o.nota ? o.nota : resultado(o, d).texto,
                  ],
                ]}
              />
            </Card>
          )}

          <LiquidacionCostos o={o} />

          {o.proyecto && o.etapa >= 3 && <PlanUnidad o={o} />}

          <Card className="gap-3 p-5">
            <h2 className="text-[22px]">
              {o.etapa >= 2 ? "Lo acordado" : "La oferta"}
            </h2>
            <Filas
              filas={[
                [
                  o.etapa >= 2 ? "Precio acordado" : "Sobre la mesa",
                  `${pesos(acordado(o))} · ${diferencia(acordado(o), o.precio)}`,
                ],
                ["Precio publicado", pesos(o.precio)],
                ["Forma de pago", FORMAS_PAGO[o.pago]],
                ...(o.financia
                  ? ([["Financia", pesos(o.financia)]] as const)
                  : []),
                [
                  o.proyecto ? "Entrega" : "Escrituras",
                  o.proyecto ? "Cuando termine la obra" : o.escrituras,
                ],
                ["Comprador", o.comprador],
                ["Vendedor", o.vendedor],
                ...(o.etapa < 2 && o.vigencia
                  ? ([["La oferta vale", `${o.vigencia} días`]] as const)
                  : []),
              ]}
            />
            {o.mensaje && <p>“{o.mensaje}”</p>}
          </Card>

          {!!o.contras?.length && (
            <Card className="gap-3 p-5">
              <h2 className="text-[22px]">Negociación</h2>
              <Filas
                filas={[
                  [`${o.comprador} ofreció`, pesos(o.valor)],
                  ...o.contras.map(
                    (c) =>
                      [
                        `${o[c.de]} contraofertó`,
                        `${pesos(c.valor)} · ${c.escrituras.toLowerCase()}`,
                      ] as const
                  ),
                ]}
              />
              {o.contras.at(-1)?.mensaje && (
                <p>“{o.contras.at(-1)?.mensaje}”</p>
              )}
              <p className="text-sm text-muted-foreground">
                Contraofertas usadas: {rondas(o, "vendedor")} de {MAX_CONTRAS}{" "}
                del vendedor y {rondas(o, "comprador")} de {MAX_CONTRAS} del
                comprador.
              </p>
            </Card>
          )}

          {o.etapa >= 2 && (
            <Card className="gap-3 p-5">
              <h2 className="text-[22px]">Pagos y firmas</h2>
              <Filas
                filas={[
                  ...pagosDe(o).map(
                    (p) =>
                      [
                        p.nombre,
                        `${pesos(p.valor)} · ${p.pagado ? "Pagado" : p.nombre === o.pagoFallido?.pago ? "Rechazado" : "Pendiente"}`,
                      ] as const
                  ),
                  ...(o.etapa >= 3
                    ? (["comprador", "vendedor"] as const).map(
                        (p) =>
                          [
                            `Firma de ${o[p]}`,
                            o.etapa > 3 || firmas[p] ? "Firmó" : "Pendiente",
                          ] as const
                      )
                    : []),
                  ...(o.cita
                    ? ([
                        ["Cita en la notaría", textoCita(o.cita)],
                        ["Reprogramaciones", `${o.reprogramada ? 1 : 0} de 1`],
                      ] as const)
                    : []),
                  ...(o.escriturasFirmadas
                    ? ([
                        ["Escrituras", "Firmadas"],
                        ["Registro", o.registro ?? "En registro"],
                        ...(o.financia
                          ? ([
                              [
                                "Crédito",
                                o.desembolsado ? "Desembolsado" : "Pendiente",
                              ],
                            ] as const)
                          : []),
                      ] as const)
                    : []),
                ]}
              />
              {o.registro === "Devuelto" && o.nota && <p>{o.nota}</p>}
            </Card>
          )}

          {o.etapa >= 3 && (
            <DocumentosOferta
              o={base}
              quien={quien}
              puede={cierra && puede("subir-documentos-del-cierre")}
            />
          )}

          <Etapas o={o} />
        </div>

        <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-20">
          <PasoOferta
            o={base}
            quien={quien}
            puede={o.etapa < 2 ? responde : cierra}
            abrir={setVentana}
            onAviso={setAviso}
          />

          <Card className="gap-3 p-5">
            <FotoInmueble
              foto={inmueble?.fotos?.[0]}
              className="aspect-[16/9] w-full rounded-lg"
            />
            <Filas
              filas={[
                ["Asesor", asesor ? nombreCompleto(asesor) : "Sin asignar"],
              ]}
            />
            {inmueble && (
              <Link
                href={`/inmuebles/ficha?id=${inmueble.id}`}
                className={buttonVariants({ variant: "outline" })}
              >
                Ver el inmueble
              </Link>
            )}
          </Card>
        </aside>
      </div>

      <Dialog
        open={!!ventana}
        onOpenChange={(abierto) => !abierto && setVentana(undefined)}
      >
        {ventana && (
          <VentanaOferta
            key={ventana}
            ventana={ventana}
            o={base}
            quien={quien}
            onListo={(texto) => {
              setAviso(texto)
              setVentana(undefined)
            }}
          />
        )}
      </Dialog>
    </>
  )
}
