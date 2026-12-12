"use client"

/* Una oferta: lo que envió el comprador, en qué etapa va con lo que hace cada
   parte, y el paso que le toca a Serrano. */
import { History } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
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
import { alcanza, ETAPAS_OFERTA, type Oferta } from "@/lib/casos"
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
  const [dialogo, setDialogo] = useState<"contra" | "cita" | null>(null)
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
    dato: { campo?: string; antes?: string; despues?: string } = {}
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

  function aceptar(deQuien: string) {
    guardar(
      { etapa: 2 },
      `Registró que ${deQuien} aceptó`,
      "Oferta aceptada: falta el apartado.",
      pasa(2)
    )
    cerrarLasDemas(o, quien)
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const texto = (k: string) => String(datos.get(k) ?? "").trim()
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
        "Contraoferta enviada al comprador.",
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
      { cita },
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
  const rechazar = (
    <Confirmar
      boton={o.contra ? "El comprador se retiró" : "El vendedor rechazó"}
      variant="destructive"
      titulo="Cerrar la oferta"
      detalle={`Se cierra la oferta de ${o.comprador}. No se puede deshacer.`}
      onConfirmar={() =>
        guardar(
          { cierre: o.contra ? "Retirada" : "Rechazada" },
          o.contra
            ? "Registró que el comprador se retiró"
            : "Registró que el vendedor rechazó",
          "La oferta quedó cerrada."
        )
      }
    />
  )

  const { serrano, texto } = turno(o)
  const estado = estadoDe(o)
  const pagos = [
    ["Apartado (1 %)", 0.01, o.etapa > 2],
    ["Promesa (10 %)", 0.1, o.etapa > 3],
    ["Saldo (89 %)", 0.89, !!o.saldoPagado || o.cierre === "Entregada"],
  ] as const

  return (
    <>
      <Volver href="/ofertas" />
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
            {!o.cierre && puedePaso && (
              <>
                {o.etapa === 0 && (
                  <Button
                    onClick={() =>
                      guardar(
                        { etapa: 1 },
                        "Verificó la oferta y avisó al vendedor",
                        `${o.vendedor} ya puede decidir.`,
                        pasa(1)
                      )
                    }
                  >
                    Avisar al vendedor
                  </Button>
                )}
                {o.etapa === 1 && !o.contra && (
                  <>
                    <Confirmar
                      boton="El vendedor aceptó"
                      titulo="Aceptar la oferta"
                      detalle={`${o.comprador} tendrá que pagar el apartado. Las demás ofertas de este inmueble se cierran.`}
                      onConfirmar={() => aceptar("el vendedor")}
                    />
                    <Button
                      variant="outline"
                      onClick={() => setDialogo("contra")}
                    >
                      Registrar contraoferta
                    </Button>
                    {rechazar}
                  </>
                )}
                {o.etapa === 1 && o.contra && (
                  <>
                    <Confirmar
                      boton="El comprador aceptó"
                      titulo="Aceptar la contraoferta"
                      detalle={`El acuerdo queda en ${pesos(o.contra.valor)}.`}
                      onConfirmar={() => aceptar("el comprador")}
                    />
                    {recordar(o.comprador)}
                    {rechazar}
                  </>
                )}
                {o.etapa === 2 && (
                  <>
                    {recordar(o.comprador)}
                    {simular("confirmar el apartado", () =>
                      guardar(
                        { etapa: 3 },
                        "La pasarela confirmó el apartado",
                        "Apartado recibido: envía la promesa.",
                        pasa(3)
                      )
                    )}
                  </>
                )}
                {o.etapa === 3 && !o.promesaEnviada && (
                  <Button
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
                {o.etapa === 3 && o.promesaEnviada && (
                  <>
                    <Confirmar
                      boton="Registrar firmas y 10 %"
                      titulo="Registrar la promesa"
                      detalle="Confirma que las dos partes firmaron y que el 10 % fue pagado."
                      onConfirmar={() =>
                        guardar(
                          { etapa: 4 },
                          "Registró la promesa firmada",
                          "Promesa firmada: programa la notaría.",
                          pasa(4)
                        )
                      }
                    />
                    {recordar(`${o.comprador} y ${o.vendedor}`)}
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
                      simular("confirmar el saldo", () =>
                        guardar(
                          { saldoPagado: true },
                          "La pasarela confirmó el saldo",
                          "Saldo recibido."
                        )
                      )}
                    {o.cita && o.saldoPagado && (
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
                : "Cita en la notaría"
            }
            description={
              dialogo === "contra"
                ? `Lo que propone ${o.vendedor}. ${o.comprador} decide en su plataforma.`
                : "Comprador y vendedor la verán en su plataforma."
            }
          >
            <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
              {dialogo === "contra" ? (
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
                <Button type="submit">Guardar</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
