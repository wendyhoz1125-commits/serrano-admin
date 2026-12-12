"use client"

/* Una oferta: lo que envió el comprador, en qué etapa va con lo que hace cada
   parte, y el paso que le toca a Serrano. */
import { History } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { DocumentosOferta } from "@/components/panel/oferta-documentos"
import { Confirmar } from "@/components/panel/confirmar"
import { FotoInmueble } from "@/components/panel/foto-inmueble"
import { PageHead } from "@/components/panel/page-head"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Input, Label, Select } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  alcanza,
  ETAPAS_OFERTA,
  type Oferta,
  type TipoRespuesta,
} from "@/lib/casos"
import { inmuebles, pesos } from "@/lib/inmuebles"
import {
  acordado,
  cerrarLasDemas,
  completa,
  diferencia,
  estadoDe,
  FORMAS_PAGO,
  guardarOferta,
  PARTES,
  RESPUESTAS,
  textoCita,
  textoEtapa,
  turno,
} from "@/lib/ofertas"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

const PLAZOS = ["En 30 días", "En 45 días", "En 60 días", "En 90 días"]
const ROLES = [
  ["comprador", "Comprador"],
  ["vendedor", "Vendedor"],
  ["serrano", "Serrano (tú)"],
] as const

function Filas({ filas }: { filas: [string, string][] }) {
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
  const actual = o.cierre === "Entregada" ? 5 : o.etapa
  return (
    <Card className="gap-4 p-5">
      <h2 className="text-[22px]">
        {o.cierre ? "Etapas" : textoEtapa(o.etapa)}
      </h2>
      <ol className="flex flex-col">
        {ETAPAS_OFERTA.map((nombre, k) => {
          const hecho = k < actual
          const enCurso = k === actual && !o.cierre
          const partes = ROLES.map(([rol, quien]) => (
            <span key={rol} className="block">
              <b className="text-foreground">{quien}:</b> {PARTES[k][rol]}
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

export function OfertaDetalle({ o: base }: { o: Oferta }) {
  const o = completa(base)
  const { usuario, puede } = useSesion()
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const asesor = usuarios.useValor().find((u) => u.id === o.asesor)
  const inmueble = inmuebles.useValor().find((i) => i.titulo === o.inmueble)
  const [aviso, setAviso] = useState("")
  const [dialogo, setDialogo] = useState<
    "contra" | "cita" | "correccion" | null
  >(null)
  const [error, setError] = useState("")

  const responde = alcanza(usuario?.id, puede)(
    "responder-cualquier-oferta",
    "responder-solo-sus-ofertas"
  )(o)
  const cierra = puede("actualizar-la-etapa-del-cierre")
  const puedePaso = o.etapa <= 2 ? responde : cierra

  function guardar(
    cambio: Partial<Oferta>,
    accion: string,
    texto: string,
    dato: {
      campo?: string
      antes?: string
      despues?: string
      motivo?: string
    } = {}
  ) {
    guardarOferta(base, cambio, quien, { accion, ...dato })
    setAviso(texto)
    setDialogo(null)
    setError("")
  }
  const pasa = (etapa: number) => ({
    campo: "Etapa",
    antes: ETAPAS_OFERTA[o.etapa],
    despues: ETAPAS_OFERTA[etapa],
  })

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const texto = (k: string) => String(datos.get(k) ?? "").trim()
    if (dialogo === "correccion") {
      const pedido = texto("correccion")
      if (!pedido) return setError("Escribe qué hay que corregir.")
      if (o.respuesta) {
        return guardar(
          { respuesta: { ...o.respuesta, correccion: pedido } },
          "Solicitó una aclaración",
          `Le pedimos a ${persona} que aclare. (Modo de prueba.)`,
          { campo: "Aclaración pedida", despues: pedido }
        )
      }
      const aQuien = o.contra ? o.vendedor : o.comprador
      return guardar(
        o.contra
          ? { contra: { ...o.contra, correccion: pedido } }
          : { correccion: pedido },
        "Solicitó una corrección",
        `Le pedimos a ${aQuien} que corrija. (Modo de prueba.)`,
        { campo: "Corrección pedida", despues: pedido }
      )
    }
    if (dialogo === "contra") {
      const valor = Number(texto("valor").replace(/\D/g, ""))
      if (!valor) return setError("Escribe el valor de la contraoferta.")
      return guardar(
        {
          contra: {
            valor,
            escrituras: texto("escrituras"),
            mensaje: texto("mensaje") || undefined,
          },
        },
        "Registró la contraoferta del vendedor",
        "Revisa la contraoferta antes de enviarla al comprador.",
        { campo: "Valor", antes: pesos(o.valor), despues: pesos(valor) }
      )
    }
    const cita = {
      notaria: texto("notaria"),
      fecha: texto("fecha"),
      hora: texto("hora"),
    }
    if (!cita.notaria || !cita.fecha || !cita.hora)
      return setError("Completa la notaría, la fecha y la hora.")
    guardar(
      { cita, respuesta: undefined },
      o.cita
        ? "Cambió la cita en la notaría"
        : "Programó la cita en la notaría",
      "Cita guardada: comprador y vendedor la ven en su plataforma.",
      {
        campo: "Cita",
        antes: o.cita && textoCita(o.cita),
        despues: textoCita(cita),
      }
    )
  }

  /* Lo que confirma la pasarela se simula mientras no hay servidor. */
  const simular = (texto: string, al: () => void) => (
    <Button variant="ghost" onClick={al}>
      Modo de prueba: {texto}
    </Button>
  )
  const recordar = (a: string) => (
    <Button
      variant="outline"
      onClick={() =>
        setAviso(`Le enviamos el recordatorio a ${a}. (Modo de prueba.)`)
      }
    >
      Enviar recordatorio
    </Button>
  )
  /* La respuesta de una parte: llega, el asesor la revisa y avisa a la otra. */
  const de = o.respuesta && RESPUESTAS[o.respuesta.tipo].de
  const persona = de === "vendedor" ? o.vendedor : o.comprador
  const otra = de === "vendedor" ? o.comprador : o.vendedor
  const llega = (texto: string, tipo: TipoRespuesta) =>
    simular(texto, () => {
      const r = RESPUESTAS[tipo]
      guardarOferta(
        base,
        { respuesta: { tipo, mensaje: r.mensaje || undefined } },
        r.de === "vendedor" ? o.vendedor : o.comprador,
        { accion: r.accion }
      )
      setAviso("Llegó una respuesta: revísala antes de avisar a la otra parte.")
    })

  const faltaFirmada =
    !!o.respuesta?.tipo.endsWith("firma") &&
    !!(de === "comprador" ? o.firmas?.vendedor : o.firmas?.comprador) &&
    !o.documentos?.promesaFirmada

  function aprobarRespuesta(tipo: TipoRespuesta) {
    const acepta = tipo === "vendedor-acepta" || tipo === "comprador-acepta"
    if (tipo === "comprador-firma" || tipo === "vendedor-firma") {
      const firmas = { ...o.firmas, [de!]: true }
      const ambas = !!firmas.comprador && !!firmas.vendedor
      guardar(
        { firmas, respuesta: undefined, ...(ambas && { etapa: 4 }) },
        `Verificó la firma del ${de}`,
        ambas
          ? "Las dos firmas están verificadas: programa la notaría."
          : `Firma verificada. Le avisamos a ${otra}.`,
        ambas ? pasa(4) : { campo: "Firma", despues: `${persona} firmó` }
      )
      return
    }
    const cambio: Partial<Oferta> = acepta
      ? { etapa: 2 }
      : tipo === "vendedor-rechaza"
        ? { cierre: "Rechazada" }
        : tipo === "comprador-retira"
          ? { cierre: "Retirada" }
          : tipo === "apartado"
            ? { etapa: 3 }
            : { saldoPagado: true }
    /* Sin aprobar, la oferta no le ha llegado al vendedor. */
    const sinAviso = tipo === "comprador-retira" && o.etapa === 0
    guardar(
      { ...cambio, respuesta: undefined },
      sinAviso
        ? "Confirmó el retiro"
        : `Revisó la respuesta y le avisó a ${otra}`,
      sinAviso ? "La oferta quedó cerrada." : `Le avisamos a ${otra}.`,
      cambio.etapa === undefined
        ? { campo: "Respuesta", despues: RESPUESTAS[tipo].accion }
        : pasa(cambio.etapa)
    )
    if (acepta) cerrarLasDemas(o, quien)
  }

  const { serrano, texto } = turno(o)
  const estado = estadoDe(o)
  const pagos = [
    ["Apartado (1 %)", 0.01, o.etapa > 2],
    ["Promesa (10 %)", 0.1, o.etapa > 3 || !!o.firmas?.comprador],
    ["Saldo (89 %)", 0.89, !!o.saldoPagado || o.cierre === "Entregada"],
  ] as const

  return (
    <>
      <Volver href={`/ofertas?inmueble=${encodeURIComponent(o.inmueble)}`} />
      <PageHead
        title={o.inmueble}
        subtitle={`${o.ciudad} · oferta de ${o.comprador}`}
        actions={
          <>
            <Badge variant={estado.variante}>{estado.texto}</Badge>
            <Link
              href={`/ofertas/trazabilidad?id=${o.id}`}
              aria-label="Trazabilidad"
              title="Trazabilidad"
              className={buttonVariants({
                variant: "outline",
                size: "icon-sm",
              })}
            >
              <History aria-hidden />
            </Link>
          </>
        }
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-5">
          <Card className="gap-3 p-5">
            <h2 className="text-[22px]">Lo que ofreció</h2>
            <Filas
              filas={[
                ["Oferta", pesos(o.valor)],
                [
                  "Precio publicado",
                  `${pesos(o.precio)} · ofrece ${diferencia(o.valor, o.precio)}`,
                ],
                ["Forma de pago", FORMAS_PAGO[o.pago]],
                ...(o.financia
                  ? ([["Financia", pesos(o.financia)]] as [string, string][])
                  : []),
                ["Escrituras", o.escrituras],
                ["Comprador", o.comprador],
                ["Vendedor", o.vendedor],
              ]}
            />
            {o.mensaje && <p>“{o.mensaje}”</p>}
          </Card>

          {(o.contra?.correccion ?? o.correccion) && (
            <Card className="gap-2 p-5">
              <h2 className="text-[22px]">Corrección solicitada</h2>
              <p>{o.contra?.correccion ?? o.correccion}</p>
            </Card>
          )}

          {o.respuesta && !o.cierre && (
            <Card className="gap-2 p-5">
              <h2 className="text-[22px]">Respuesta por revisar</h2>
              <p>
                <b>{persona}</b>:{" "}
                {RESPUESTAS[o.respuesta.tipo].accion.toLowerCase()}.
              </p>
              {o.respuesta.mensaje && <p>“{o.respuesta.mensaje}”</p>}
              {o.respuesta.correccion && (
                <p className="text-muted-foreground">
                  Aclaración pedida: {o.respuesta.correccion}
                </p>
              )}
            </Card>
          )}

          {o.contra && (
            <Card className="gap-3 p-5">
              <h2 className="text-[22px]">Contraoferta del vendedor</h2>
              <Filas
                filas={[
                  ["Valor", pesos(o.contra.valor)],
                  ["Escrituras", o.contra.escrituras],
                ]}
              />
              {o.contra.mensaje && <p>“{o.contra.mensaje}”</p>}
            </Card>
          )}

          {o.etapa >= 2 && (
            <Card className="gap-3 p-5">
              <h2 className="text-[22px]">Pagos</h2>
              <Filas
                filas={pagos.map(([k, parte, pagado]) => [
                  k,
                  `${pesos(Math.round(acordado(o) * parte))} · ${pagado ? "Pagado" : "Pendiente"}`,
                ])}
              />
              {o.cita && (
                <p className="text-muted-foreground">
                  Cita: {textoCita(o.cita)}.
                </p>
              )}
            </Card>
          )}

          {o.promesaEnviada && (
            <Card className="gap-3 p-5">
              <h2 className="text-[22px]">Firmas de la promesa</h2>
              <Filas
                filas={(["comprador", "vendedor"] as const).map((parte) => [
                  o[parte],
                  o.etapa > 3 || o.firmas?.[parte]
                    ? "Firma verificada"
                    : o.respuesta?.tipo === `${parte}-firma`
                      ? "Firmó, por verificar"
                      : "Pendiente",
                ])}
              />
            </Card>
          )}

          {o.etapa >= 2 && (
            <DocumentosOferta o={base} quien={quien} puede={cierra} />
          )}

          <Etapas o={o} />
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-20">
          <Card className="gap-3 p-5">
            <h2 className="text-[22px]">
              {o.cierre ? "Cerrada" : serrano ? "Te toca" : "En espera"}
            </h2>
            <p className="text-muted-foreground">{texto}.</p>
            {!o.cierre && !puedePaso && (
              <p className="text-sm">
                Tu tipo de usuario no puede registrar este paso.
              </p>
            )}
            {!o.cierre && puedePaso && o.respuesta && (
              <>
                {o.respuesta.correccion ? (
                  <>
                    {recordar(persona)}
                    {simular("llega la aclaración", () =>
                      guardar(
                        {
                          respuesta: {
                            ...o.respuesta!,
                            correccion: undefined,
                          },
                        },
                        "Recibió la aclaración",
                        "Revisa la respuesta aclarada."
                      )
                    )}
                  </>
                ) : (
                  <>
                    {o.respuesta.tipo.endsWith("otra-fecha") ? (
                      <Button onClick={() => setDialogo("cita")}>
                        Programar otra fecha
                      </Button>
                    ) : (
                      <Button
                        disabled={faltaFirmada}
                        onClick={() => aprobarRespuesta(o.respuesta!.tipo)}
                      >
                        {o.respuesta.tipo === "comprador-retira" &&
                        o.etapa === 0
                          ? "Confirmar el retiro"
                          : `${o.respuesta.tipo.endsWith("firma") ? "Verificar firma" : "Aprobar"} y avisar al ${de === "vendedor" ? "comprador" : "vendedor"}`}
                      </Button>
                    )}
                    {faltaFirmada && (
                      <p className="text-sm text-muted-foreground">
                        Es la última firma: adjunta la promesa firmada en
                        Documentos.
                      </p>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => setDialogo("correccion")}
                    >
                      Solicitar aclaración
                    </Button>
                  </>
                )}
              </>
            )}
            {!o.cierre && puedePaso && !o.respuesta && (
              <>
                {o.etapa === 0 && !o.correccion && (
                  <>
                    <Button
                      onClick={() =>
                        guardar(
                          { etapa: 1 },
                          "Aprobó la oferta y la envió al vendedor",
                          `La oferta ya le llegó a ${o.vendedor}.`,
                          pasa(1)
                        )
                      }
                    >
                      Aprobar y enviar al vendedor
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setDialogo("correccion")}
                    >
                      Solicitar corrección
                    </Button>
                  </>
                )}
                {o.etapa === 0 && o.correccion && (
                  <>
                    {recordar(o.comprador)}
                    {simular("llega la oferta corregida", () =>
                      guardar(
                        { correccion: undefined },
                        "El comprador envió la oferta corregida",
                        "Revisa la oferta corregida."
                      )
                    )}
                    {llega("el comprador retira", "comprador-retira")}
                  </>
                )}
                {o.etapa === 1 && o.contra?.correccion && (
                  <>
                    <Button onClick={() => setDialogo("contra")}>
                      Registrar la corrección
                    </Button>
                    {recordar(o.vendedor)}
                  </>
                )}
                {o.etapa === 1 &&
                  o.contra &&
                  !o.contra.revisada &&
                  !o.contra.correccion && (
                    <>
                      <Button
                        onClick={() =>
                          guardar(
                            { contra: { ...o.contra!, revisada: true } },
                            "Aprobó la contraoferta y la envió al comprador",
                            `La contraoferta ya le llegó a ${o.comprador}.`,
                            {
                              campo: "Contraoferta",
                              despues: pesos(o.contra!.valor),
                            }
                          )
                        }
                      >
                        Aprobar y enviar al comprador
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setDialogo("correccion")}
                      >
                        Solicitar corrección
                      </Button>
                    </>
                  )}
                {o.etapa === 1 && !o.contra && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => setDialogo("contra")}
                    >
                      Registrar contraoferta
                    </Button>
                    {llega("el vendedor acepta", "vendedor-acepta")}
                    {llega("el vendedor rechaza", "vendedor-rechaza")}
                  </>
                )}
                {o.etapa === 1 && o.contra?.revisada && (
                  <>
                    {recordar(o.comprador)}
                    {llega("el comprador acepta", "comprador-acepta")}
                    {llega("el comprador se retira", "comprador-retira")}
                  </>
                )}
                {o.etapa === 2 && (
                  <>
                    {recordar(o.comprador)}
                    {llega("el comprador paga el apartado", "apartado")}
                  </>
                )}
                {o.etapa === 3 && !o.promesaEnviada && (
                  <Button
                    disabled={!o.documentos?.promesa}
                    onClick={() =>
                      guardar(
                        { promesaEnviada: true },
                        "Envió la promesa a firma",
                        "Comprador y vendedor ya pueden firmarla."
                      )
                    }
                  >
                    Enviar promesa a firma
                  </Button>
                )}
                {o.etapa === 3 && !o.documentos?.promesa && (
                  <p className="text-sm text-muted-foreground">
                    Para enviarla, crea o adjunta la promesa en Documentos.
                  </p>
                )}
                {o.etapa === 3 && o.promesaEnviada && (
                  <>
                    {recordar(
                      [
                        !o.firmas?.comprador && o.comprador,
                        !o.firmas?.vendedor && o.vendedor,
                      ]
                        .filter(Boolean)
                        .join(" y ")
                    )}
                    {!o.firmas?.comprador &&
                      llega("el comprador firma y paga", "comprador-firma")}
                    {!o.firmas?.vendedor &&
                      llega("el vendedor firma", "vendedor-firma")}
                  </>
                )}
                {o.etapa === 4 && (
                  <>
                    <Button
                      variant={o.cita ? "outline" : "default"}
                      onClick={() => setDialogo("cita")}
                    >
                      {o.cita ? "Cambiar la cita" : "Programar la notaría"}
                    </Button>
                    {o.cita &&
                      !o.saldoPagado &&
                      llega("el comprador paga el saldo", "saldo")}
                    {o.cita && (
                      <>
                        {llega(
                          "el comprador pide otra fecha",
                          "comprador-otra-fecha"
                        )}
                        {llega(
                          "el vendedor pide otra fecha",
                          "vendedor-otra-fecha"
                        )}
                      </>
                    )}
                    {o.cita && o.saldoPagado && !o.documentos?.escritura && (
                      <p className="text-sm text-muted-foreground">
                        Para cerrar, adjunta la escritura firmada en Documentos.
                      </p>
                    )}
                    {o.cita && o.saldoPagado && o.documentos?.escritura && (
                      <Confirmar
                        boton="Registrar escrituras y entrega"
                        titulo="Cerrar la venta"
                        detalle="Se firmaron las escrituras y se entregó el inmueble."
                        onConfirmar={() =>
                          guardar(
                            { cierre: "Entregada" },
                            "Registró las escrituras y la entrega",
                            "Venta cerrada."
                          )
                        }
                      />
                    )}
                  </>
                )}
              </>
            )}
          </Card>

          <Card className="gap-3 p-5">
            <div>
              <FotoInmueble
                foto={inmueble?.fotos?.[0]}
                className="aspect-[16/9] w-full rounded-lg"
              />
            </div>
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
        open={dialogo !== null}
        onOpenChange={(abierto) => {
          if (!abierto) {
            setDialogo(null)
            setError("")
          }
        }}
      >
        {dialogo && (
          <DialogContent
            title={
              dialogo === "contra"
                ? "Registrar contraoferta"
                : dialogo === "cita"
                  ? "Cita en la notaría"
                  : o.respuesta
                    ? "Solicitar aclaración"
                    : "Solicitar corrección"
            }
            description={
              dialogo === "contra"
                ? `Lo que propone ${o.vendedor}. La revisas antes de que le llegue a ${o.comprador}.`
                : dialogo === "cita"
                  ? "Comprador y vendedor la verán en su plataforma."
                  : o.respuesta
                    ? `No le llega a ${otra} hasta que ${persona} aclare.`
                    : o.contra
                      ? `No le llega a ${o.comprador} hasta que ${o.vendedor} la corrija.`
                      : `No le llega a ${o.vendedor} hasta que ${o.comprador} la corrija.`
            }
          >
            <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
              {dialogo === "correccion" ? (
                <Field>
                  <Label htmlFor="correccion">
                    {o.respuesta
                      ? "Qué hay que aclarar"
                      : "Qué hay que corregir"}
                  </Label>
                  <Textarea id="correccion" name="correccion" rows={3} />
                </Field>
              ) : dialogo === "contra" ? (
                <>
                  <Field>
                    <Label htmlFor="valor">Valor</Label>
                    <Input
                      id="valor"
                      name="valor"
                      inputMode="numeric"
                      placeholder={pesos(o.precio)}
                    />
                  </Field>
                  <Field>
                    <Label htmlFor="escrituras">Escrituras</Label>
                    <Select
                      id="escrituras"
                      name="escrituras"
                      defaultValue={o.escrituras}
                    >
                      {PLAZOS.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field>
                    <Label htmlFor="mensaje">Mensaje (opcional)</Label>
                    <Textarea id="mensaje" name="mensaje" rows={3} />
                  </Field>
                </>
              ) : (
                <>
                  <Field>
                    <Label htmlFor="notaria">Notaría</Label>
                    <Input
                      id="notaria"
                      name="notaria"
                      defaultValue={o.cita?.notaria}
                    />
                  </Field>
                  <Field>
                    <Label htmlFor="fecha">Fecha</Label>
                    <Input
                      id="fecha"
                      name="fecha"
                      type="date"
                      defaultValue={o.cita?.fecha}
                    />
                  </Field>
                  <Field>
                    <Label htmlFor="hora">Hora</Label>
                    <Input
                      id="hora"
                      name="hora"
                      type="time"
                      defaultValue={o.cita?.hora}
                    />
                  </Field>
                </>
              )}
              <MensajeError id="oferta-error">{error}</MensajeError>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>
                  Cancelar
                </DialogClose>
                <Button type="submit">
                  {dialogo === "correccion" ? "Enviar solicitud" : "Guardar"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
