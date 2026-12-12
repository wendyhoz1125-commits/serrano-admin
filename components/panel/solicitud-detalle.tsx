"use client"

/* Una solicitud: lo que envió el cliente y el paso que le toca a Serrano.
   Nada pasa al banco, a la aseguradora o al cliente sin que el asesor lo revise. */
import { History } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { Confirmar } from "@/components/panel/confirmar"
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
import { alcanza, ETAPAS_SOLICITUD, type Solicitud } from "@/lib/casos"
import { pesos } from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"
import {
  estadoSolicitud,
  guardarSolicitud,
  nombreSolicitud,
  turnoSolicitud,
} from "@/lib/solicitudes"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

type Ventana = "falta" | "opcion" | "poliza" | "banco"

const TITULOS: Record<Ventana, string> = {
  falta: "Pedir al cliente",
  opcion: "Agregar una opción",
  poliza: "Cargar la póliza",
  banco: "Respuesta del banco",
}

function Filas({ filas }: { filas: (readonly [string, string])[] }) {
  return (
    <dl className="flex flex-col divide-y">
      {filas.map(([k, v]) => (
        <div key={k} className="flex flex-wrap justify-between gap-3 py-2">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-right font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function SolicitudDetalle({ s }: { s: Solicitud }) {
  const { usuario, puede } = useSesion()
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const asesor = usuarios.useValor().find((u) => u.id === s.asesor)
  const [aviso, setAviso] = useState("")
  const [ventana, setVentana] = useState<Ventana>()
  const [error, setError] = useState("")

  const gestiona = alcanza(usuario?.id, puede)(
    "gestionar-cualquier-solicitud",
    "gestionar-solo-sus-solicitudes"
  )(s)
  const etapas = ETAPAS_SOLICITUD[s.clase]
  const estado = estadoSolicitud(s)
  const { serrano, texto } = turnoSolicitud(s)
  const seguro = s.clase === "seguro"
  const entidad = seguro ? "la aseguradora" : "el banco"
  const elegida = s.elegida === undefined ? undefined : s.opciones?.[s.elegida]
  const terminada = !!s.cierre || !!s.poliza || s.documentos === "enviados"

  function guardar(
    cambio: Partial<Solicitud>,
    accion: string,
    mensaje: string,
    dato: { campo?: string; despues?: string; motivo?: string } = {},
    autor = quien
  ) {
    guardarSolicitud(s, cambio, autor, { accion, ...dato })
    setAviso(mensaje)
    setVentana(undefined)
    setError("")
  }
  const pasa = (etapa: number) => ({
    campo: "Etapa",
    despues: etapas[etapa],
  })

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const datos = new FormData(e.currentTarget)
    const valor = (k: string) => String(datos.get(k) ?? "").trim()
    const numero = (k: string) => Number(valor(k).replace(/\D/g, ""))

    if (ventana === "falta") {
      const pedido = valor("pedido")
      if (!pedido) return setError("Escribe qué necesitas que envíe.")
      return guardar(
        { falta: { texto: pedido } },
        seguro ? "Pidió información" : "Pidió correcciones",
        `Le pedimos a ${s.cliente} que lo complete. (Modo de prueba.)`,
        { campo: "Lo pedido", despues: pedido }
      )
    }
    if (ventana === "opcion") {
      const aseguradora = valor("aseguradora")
      const mensual = numero("mensual")
      if (!aseguradora || !mensual)
        return setError("Escribe la aseguradora y el valor mensual.")
      return guardar(
        { opciones: [...(s.opciones ?? []), { aseguradora, mensual }] },
        "Agregó una opción",
        "Opción agregada.",
        { campo: aseguradora, despues: `${pesos(mensual)} al mes` }
      )
    }
    if (ventana === "poliza") {
      const poliza = {
        numero: valor("numero"),
        vigencia: valor("vigencia"),
      }
      if (!poliza.numero || !poliza.vigencia)
        return setError("Escribe el número y la vigencia.")
      return guardar(
        { poliza, etapa: 3 },
        "Verificó el pago y cargó la póliza",
        `La póliza ya la ve ${s.cliente}.`,
        { campo: "Póliza", despues: poliza.numero }
      )
    }
    const aprobado = valor("decision") === "Aprobado"
    const motivo = valor("motivo")
    if (!aprobado && !motivo)
      return setError("Escribe por qué no lo aprobaron.")
    guardar(
      {
        etapa: 2,
        respuesta: {
          aprobado,
          motivo: motivo || undefined,
          puedes: aprobado ? undefined : numero("puedes") || undefined,
        },
      },
      "Registró la respuesta del banco",
      "Revísala antes de avisar al cliente.",
      {
        campo: "Decisión",
        despues: aprobado ? "Aprobado" : "No aprobado",
        motivo: motivo || undefined,
      }
    )
  }

  /* Lo que llega desde la plataforma cliente se simula mientras no hay servidor. */
  const llega = (
    etiqueta: string,
    cambio: Partial<Solicitud>,
    accion: string
  ) => (
    <Button
      variant="ghost"
      onClick={() =>
        guardar(cambio, accion, "Llegó del cliente.", {}, s.cliente)
      }
    >
      Modo de prueba: {etiqueta}
    </Button>
  )
  const principal = (etiqueta: string, al: () => void) => (
    <Button onClick={al}>{etiqueta}</Button>
  )
  const abrir = (v: Ventana, etiqueta: string, secundaria = true) => (
    <Button
      variant={secundaria ? "outline" : "default"}
      onClick={() => setVentana(v)}
    >
      {etiqueta}
    </Button>
  )
  const recordar = (
    <Button
      variant="outline"
      onClick={() =>
        setAviso(
          `Le enviamos el recordatorio a ${s.cliente}. (Modo de prueba.)`
        )
      }
    >
      Enviar recordatorio
    </Button>
  )
  const pedir = abrir(
    "falta",
    seguro ? "Pedir información" : "Pedir correcciones"
  )

  function acciones() {
    if (s.falta)
      return s.falta.respondida ? (
        <>
          {principal("Aprobar lo recibido", () =>
            guardar({ falta: undefined }, "Aprobó lo recibido", "Aprobado.")
          )}
          {abrir("falta", "Volver a pedir")}
        </>
      ) : (
        <>
          {recordar}
          {llega(
            "el cliente lo envía",
            { falta: { ...s.falta, respondida: true } },
            "Envió lo que se le pidió"
          )}
        </>
      )

    if (seguro) {
      if (s.etapa === 0)
        return (
          <>
            {principal("Aprobar datos y cotizar", () =>
              guardar(
                { etapa: 1 },
                "Aprobó los datos",
                "Pide las opciones a las aseguradoras.",
                pasa(1)
              )
            )}
            {pedir}
          </>
        )
      if (s.etapa === 1) {
        const cuantas = s.opciones?.length ?? 0
        return (
          <>
            {cuantas < 3 &&
              abrir("opcion", `Agregar opción (${cuantas} de 3)`, !!cuantas)}
            {cuantas > 0 &&
              principal("Enviar opciones al cliente", () =>
                guardar(
                  { etapa: 2 },
                  "Envió las opciones al cliente",
                  `${s.cliente} ya puede elegir.`,
                  pasa(2)
                )
              )}
            {pedir}
          </>
        )
      }
      if (!elegida)
        return (
          <>
            {recordar}
            {llega(
              "el cliente elige una opción",
              { elegida: 0 },
              "Eligió una opción"
            )}
          </>
        )
      if (!s.confirmada)
        return principal(`Confirmar con ${elegida.aseguradora}`, () =>
          guardar(
            { confirmada: true },
            "Confirmó la opción con la aseguradora",
            `Le avisamos a ${s.cliente} que ya puede pagar.`
          )
        )
      if (!s.pagado)
        return (
          <>
            {recordar}
            {llega("el cliente paga", { pagado: true }, "Pagó la póliza")}
          </>
        )
      return abrir("poliza", "Verificar pago y cargar póliza", false)
    }

    if (s.etapa === 0)
      return (
        <>
          {principal("Aprobar y enviar al banco", () =>
            guardar(
              { etapa: 1 },
              "Aprobó y envió al banco",
              `La solicitud ya está en ${s.producto}.`,
              pasa(1)
            )
          )}
          {pedir}
        </>
      )
    if (s.etapa === 1)
      return (
        <>
          {abrir("banco", "Registrar respuesta del banco", false)}
          {pedir}
        </>
      )
    if (s.etapa === 2 && s.respuesta) {
      const r = s.respuesta
      return (
        <>
          {principal("Aprobar y avisar al cliente", () =>
            guardar(
              r.aprobado
                ? { etapa: 3 }
                : {
                    cierre: { estado: "Rechazada", motivo: r.motivo ?? "" },
                  },
              "Avisó la respuesta al cliente",
              `Le avisamos a ${s.cliente}.`,
              {
                campo: "Decisión",
                despues: r.aprobado ? "Aprobado" : "No aprobado",
              }
            )
          )}
          {abrir("banco", "Corregir la respuesta")}
        </>
      )
    }
    if (!s.documentos)
      return (
        <>
          {recordar}
          {llega(
            "el cliente sube los documentos",
            { documentos: "recibidos" },
            "Subió los documentos"
          )}
        </>
      )
    return (
      <>
        {principal("Revisar y enviar al banco", () =>
          guardar(
            { documentos: "enviados" },
            "Revisó los documentos y los envió al banco",
            "El banco ya tiene los documentos."
          )
        )}
        {pedir}
      </>
    )
  }

  return (
    <>
      <Volver href={`/creditos-seguros?tipo=${s.clase}`} />
      <PageHead
        title={nombreSolicitud(s)}
        subtitle={`${s.id} · ${s.cliente} · enviada ${s.cuando}`}
        actions={
          <>
            <Badge variant={estado.variante}>{estado.texto}</Badge>
            <Link
              href={`/creditos-seguros/trazabilidad?id=${s.id}`}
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
            <h2 className="text-[22px]">Lo que envió</h2>
            <Filas
              filas={[
                ["Cliente", s.cliente],
                [seguro ? "Seguro" : "Banco", s.producto],
                ["Inmueble", s.inmueble],
                [seguro ? "Valor asegurado" : "Monto", pesos(s.valor)],
              ]}
            />
          </Card>

          {(s.falta || s.cierre) && (
            <Card className="gap-2 p-5">
              <h2 className="text-[22px]">
                {s.cierre
                  ? "Motivo del cierre"
                  : s.falta?.respondida
                    ? "Recibido, por revisar"
                    : "Pendiente del cliente"}
              </h2>
              <p>{s.cierre?.motivo ?? s.falta?.texto}</p>
            </Card>
          )}

          {!!s.opciones?.length && (
            <Card className="gap-3 p-5">
              <h2 className="text-[22px]">Opciones de las aseguradoras</h2>
              <Filas
                filas={s.opciones.map((o, i) => [
                  o.aseguradora + (i === s.elegida ? " · elegida" : ""),
                  `${pesos(o.mensual)} al mes`,
                ])}
              />
              {s.poliza && (
                <Filas
                  filas={[
                    ["Póliza", s.poliza.numero],
                    ["Vigencia", s.poliza.vigencia],
                  ]}
                />
              )}
            </Card>
          )}

          {s.respuesta && (
            <Card className="gap-3 p-5">
              <h2 className="text-[22px]">Respuesta del banco</h2>
              <Filas
                filas={[
                  [
                    "Decisión",
                    s.respuesta.aprobado ? "Aprobado" : "No aprobado",
                  ],
                  ...(s.respuesta.puedes
                    ? ([["Sí le prestan", pesos(s.respuesta.puedes)]] as const)
                    : []),
                ]}
              />
              {s.respuesta.motivo && <p>{s.respuesta.motivo}</p>}
            </Card>
          )}

          <Card className="gap-3 p-5">
            <h2 className="text-[22px]">
              Etapa {s.etapa + 1} de {etapas.length} · {etapas[s.etapa]}
            </h2>
            <ol className="flex flex-col gap-3">
              {etapas.map((nombre, i) => {
                const hecha = i < s.etapa || (terminada && !s.cierre)
                return (
                  <li key={nombre} className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold",
                        hecha
                          ? "bg-success text-white"
                          : i === s.etapa
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                      )}
                    >
                      {hecha ? "✓" : i + 1}
                    </span>
                    <b>{nombre}</b>
                  </li>
                )
              })}
            </ol>
          </Card>
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-20">
          <Card className="gap-3 p-5">
            <h2 className="text-[22px]">
              {terminada ? "Terminada" : serrano ? "Te toca" : "En espera"}
            </h2>
            <p className="text-muted-foreground">{texto}.</p>
            {!terminada && !gestiona && (
              <p className="text-sm">
                Tu tipo de usuario no puede gestionar esta solicitud.
              </p>
            )}
            {!terminada && gestiona && (
              <>
                {acciones()}
                <Confirmar
                  boton="El cliente desistió"
                  variant="destructive"
                  titulo="Cerrar la solicitud"
                  detalle={`Se cierra la solicitud ${s.id} sin avisar a ${entidad}. No se puede deshacer.`}
                  onConfirmar={() =>
                    guardar(
                      {
                        cierre: {
                          estado: "Cerrada",
                          motivo: "El cliente desistió.",
                        },
                      },
                      "Registró que el cliente desistió",
                      "La solicitud quedó cerrada."
                    )
                  }
                />
              </>
            )}
          </Card>
          <Card className="gap-3 p-5">
            <Filas
              filas={[
                ["Asesor", asesor ? nombreCompleto(asesor) : "Sin asignar"],
              ]}
            />
          </Card>
        </aside>
      </div>

      <Dialog
        open={!!ventana}
        onOpenChange={(abierto) => {
          if (!abierto) {
            setVentana(undefined)
            setError("")
          }
        }}
      >
        {ventana && (
          <DialogContent
            title={TITULOS[ventana]}
            description={`${s.id} · ${s.cliente}`}
          >
            <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
              {ventana === "falta" && (
                <Field>
                  <Label htmlFor="pedido">Qué necesitas que envíe</Label>
                  <Textarea id="pedido" name="pedido" rows={3} />
                </Field>
              )}
              {ventana === "opcion" && (
                <>
                  <Field>
                    <Label htmlFor="aseguradora">Aseguradora</Label>
                    <Input id="aseguradora" name="aseguradora" />
                  </Field>
                  <Field>
                    <Label htmlFor="mensual">Valor mensual (pesos)</Label>
                    <Input id="mensual" name="mensual" inputMode="numeric" />
                  </Field>
                </>
              )}
              {ventana === "poliza" && (
                <>
                  <Field>
                    <Label htmlFor="numero">Número de póliza</Label>
                    <Input id="numero" name="numero" />
                  </Field>
                  <Field>
                    <Label htmlFor="vigencia">Vigencia</Label>
                    <Input
                      id="vigencia"
                      name="vigencia"
                      placeholder="1 ene. 2027 – 1 ene. 2028"
                    />
                  </Field>
                </>
              )}
              {ventana === "banco" && (
                <>
                  <Field>
                    <Label htmlFor="decision">Decisión</Label>
                    <Select
                      id="decision"
                      name="decision"
                      defaultValue={
                        s.respuesta?.aprobado === false
                          ? "No aprobado"
                          : "Aprobado"
                      }
                    >
                      <option>Aprobado</option>
                      <option>No aprobado</option>
                    </Select>
                  </Field>
                  <Field>
                    <Label htmlFor="motivo">
                      Motivo (obligatorio si no se aprobó)
                    </Label>
                    <Textarea
                      id="motivo"
                      name="motivo"
                      rows={3}
                      defaultValue={s.respuesta?.motivo}
                    />
                  </Field>
                  <Field>
                    <Label htmlFor="puedes">
                      Monto que sí le prestan (opcional)
                    </Label>
                    <Input
                      id="puedes"
                      name="puedes"
                      inputMode="numeric"
                      defaultValue={s.respuesta?.puedes}
                    />
                  </Field>
                </>
              )}
              <MensajeError id="solicitud-error">{error}</MensajeError>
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
