"use client"

/* Una solicitud: lo que envió el cliente y el paso que le toca a Serrano.
   En los créditos el asesor consulta varias entidades y el cliente elige. */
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
import { Tip } from "@/components/ui/tooltip"
import {
  abierta,
  alcanza,
  ETAPAS_SOLICITUD,
  ofertas,
  type Entidad,
  type Solicitud,
} from "@/lib/casos"
import { pesos } from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"
import {
  aprobadas,
  compraDe,
  estadoSolicitud,
  guardarSolicitud,
  nombreSolicitud,
  turnoSolicitud,
} from "@/lib/solicitudes"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

type Ventana =
  "falta" | "opcion" | "poliza" | "consultar" | "entidad" | "enviar" | "ninguna"

/** La cuota no debe pasar de esta parte de los ingresos. */
const LIMITE_CUOTA = 0.3

const TITULOS: Record<Ventana, string> = {
  falta: "Pedir al cliente",
  opcion: "Agregar una opción",
  poliza: "Cargar la póliza",
  consultar: "Consultar una entidad",
  entidad: "Respuesta de la entidad",
  enviar: "Enviar las opciones",
  ninguna: "Ninguna entidad aprobó",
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

function RespuestaEntidad({ x, plazo }: { x: Entidad; plazo?: string }) {
  const [aprobo, setAprobo] = useState(x.estado !== "No aprobó")
  return (
    <>
      <Field>
        <Label htmlFor="decision">Respuesta de {x.nombre}</Label>
        <Select
          id="decision"
          name="decision"
          value={aprobo ? "Aprobó" : "No aprobó"}
          onChange={(e) => setAprobo(e.target.value === "Aprobó")}
        >
          <option value="Aprobó">Aprobó</option>
          <option value="No aprobó">No aprobó</option>
        </Select>
      </Field>
      {aprobo ? (
        (
          [
            ["monto", "Monto aprobado (pesos)", x.monto],
            ["tasa", "Tasa efectiva anual, en %", x.tasa],
            ["cuota", "Cuota mensual (pesos)", x.cuota],
            ["plazo", "Plazo", x.plazo ?? plazo],
          ] as const
        ).map(([id, label, valor]) => (
          <Field key={id}>
            <Label htmlFor={id}>{label}</Label>
            <Input
              id={id}
              name={id}
              inputMode={id === "plazo" ? undefined : "decimal"}
              defaultValue={valor?.toString().replace(".", ",")}
            />
          </Field>
        ))
      ) : (
        <Field>
          <Label htmlFor="motivo">Motivo</Label>
          <Textarea
            id="motivo"
            name="motivo"
            rows={3}
            defaultValue={x.motivo}
          />
        </Field>
      )}
    </>
  )
}

export function SolicitudDetalle({ s }: { s: Solicitud }) {
  const { usuario, puede } = useSesion()
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const asesor = usuarios.useValor().find((u) => u.id === s.asesor)
  const [aviso, setAviso] = useState("")
  const [ventana, setVentana] = useState<Ventana>()
  const [error, setError] = useState("")
  /* La entidad que respondió, por su posición. */
  const [cual, setCual] = useState(0)
  const compra = compraDe(s, ofertas.useValor())

  const gestiona = alcanza(usuario?.id, puede)(
    "gestionar-cualquier-solicitud",
    "gestionar-solo-sus-solicitudes"
  )(s)
  const etapas = ETAPAS_SOLICITUD[s.clase]
  const estado = estadoSolicitud(s)
  const { serrano, texto } = turnoSolicitud(s)
  const seguro = s.clase === "seguro"
  const entidad = seguro ? "la aseguradora" : "las entidades"
  const opcionesCredito = aprobadas(s)
  const credito =
    s.elegida === undefined ? undefined : opcionesCredito[s.elegida]
  const elegida = s.elegida === undefined ? undefined : s.opciones?.[s.elegida]
  const terminada = !abierta(s)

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
    if (ventana === "consultar") {
      const nombre = valor("nombre")
      if (!nombre) return setError("Escribe la entidad.")
      if (s.entidades?.some((x) => x.nombre === nombre))
        return setError("Ya la consultaste.")
      return guardar(
        {
          entidades: [...(s.entidades ?? []), { nombre, estado: "Esperando" }],
        },
        "Consultó una entidad",
        `Consulta enviada a ${nombre}.`,
        { campo: "Entidad", despues: nombre }
      )
    }
    if (ventana === "enviar") {
      const vence = valor("vence")
      if (!vence) return setError("Escribe hasta cuándo valen.")
      return guardar(
        { etapa: 2, vence },
        "Envió las opciones al cliente",
        `${s.cliente} ya puede elegir.`,
        pasa(2)
      )
    }
    const motivo = valor("motivo")
    if (ventana === "ninguna") {
      if (!motivo) return setError("Escribe por qué no lo aprobaron.")
      return guardar(
        {
          cierre: { estado: "Rechazada", motivo },
          puedes: numero("puedes") || undefined,
        },
        "Avisó que ninguna entidad aprobó",
        `Le avisamos a ${s.cliente}.`,
        { campo: "Motivo", despues: motivo }
      )
    }
    /* La respuesta de una entidad. */
    const aprobado = valor("decision") === "Aprobó"
    const { nombre } = s.entidades![cual]
    const monto = numero("monto")
    const cuota = numero("cuota")
    const tasa = Number(valor("tasa").replace(",", "."))
    if (aprobado && !(monto && cuota && tasa > 0))
      return setError("Escribe el monto, la tasa y la cuota.")
    if (!aprobado && !motivo)
      return setError("Escribe por qué no lo aprobaron.")
    const respuesta: Entidad = aprobado
      ? {
          nombre,
          estado: "Aprobó",
          monto,
          tasa,
          cuota,
          plazo: valor("plazo") || s.plazo,
        }
      : { nombre, estado: "No aprobó", motivo }
    guardar(
      { entidades: s.entidades!.map((x, i) => (i === cual ? respuesta : x)) },
      "Registró la respuesta de una entidad",
      `Respuesta de ${nombre} registrada.`,
      {
        campo: nombre,
        despues: aprobado ? `Aprobó ${pesos(monto)}` : "No aprobó",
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
    /* En los créditos la corrección la valida la IA. */
    if (s.falta && !seguro)
      return (
        <>
          {recordar}
          {llega(
            "la corrección pasa la validación",
            { falta: undefined },
            "Envió la corrección"
          )}
        </>
      )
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

    if (s.rechazo)
      return (
        <>
          {principal("El documento sirve", () =>
            guardar(
              { rechazo: undefined },
              "Aceptó el documento",
              "Documento aceptado: la solicitud sigue.",
              { campo: "Documento", despues: s.rechazo!.documento }
            )
          )}
          <Button
            variant="outline"
            onClick={() =>
              guardar(
                {
                  rechazo: undefined,
                  falta: {
                    texto: `${s.rechazo!.documento}: envía uno completo y legible.`,
                  },
                },
                "Pidió otro documento",
                `Le pedimos otro documento a ${s.cliente}. (Modo de prueba.)`,
                { campo: "Documento", despues: s.rechazo!.documento }
              )
            }
          >
            Pedir otro
          </Button>
        </>
      )
    if (s.etapa === 0)
      return (
        <>
          {principal("Empezar la gestión", () =>
            guardar(
              { etapa: 1 },
              "Empezó la gestión",
              "Consulta las entidades y registra lo que respondan.",
              pasa(1)
            )
          )}
          {pedir}
        </>
      )
    if (s.etapa === 1) {
      const lista = s.entidades ?? []
      const respondieron = lista.every((x) => x.estado !== "Esperando")
      return (
        <>
          {opcionesCredito.length > 0 &&
            abrir("enviar", "Enviar opciones al cliente", false)}
          {lista.length > 0 &&
            respondieron &&
            !opcionesCredito.length &&
            abrir("ninguna", "Ninguna entidad aprobó", false)}
          {abrir("consultar", "Consultar una entidad", !!lista.length)}
          {pedir}
        </>
      )
    }
    if (s.etapa === 2)
      return (
        <>
          {recordar}
          {llega(
            "el cliente elige una opción",
            { elegida: 0, etapa: 3 },
            "Eligió una opción"
          )}
        </>
      )
    return (
      <>
        {!s.aceptada && (
          <>
            {recordar}
            {llega(
              "el cliente acepta las condiciones",
              { aceptada: true },
              "Aceptó las condiciones"
            )}
          </>
        )}
        {s.aceptada &&
          (compra ? (
            <Link
              href={`/ofertas?id=${compra.id}`}
              className={buttonVariants()}
            >
              Ver el cierre de la compra
            </Link>
          ) : (
            <p className="text-sm text-muted-foreground">
              Todavía no hay una oferta de {s.cliente} por este inmueble.
            </p>
          ))}
        <Button
          variant="outline"
          onClick={() =>
            guardar(
              {
                etapa: 1,
                elegida: undefined,
                aceptada: undefined,
                vence: undefined,
              },
              "Volvió a buscar entidad",
              "Consulta otra entidad o vuelve a enviar las opciones.",
              pasa(1)
            )
          }
        >
          Intentar con otra entidad
        </Button>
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
            <Tip label="Trazabilidad">
              <Link
                href={`/creditos-seguros/trazabilidad?id=${s.id}`}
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
        <div className="flex flex-col gap-5">
          <Card className="gap-3 p-5">
            <h2 className="text-[22px]">Lo que envió</h2>
            <Filas
              filas={[
                ["Cliente", s.cliente],
                [seguro ? "Seguro" : "Tipo", s.producto],
                ["Inmueble", s.inmueble],
                [seguro ? "Valor asegurado" : "Monto", pesos(s.valor)],
                ...(s.ingresos
                  ? ([["Ingresos mensuales", pesos(s.ingresos)]] as const)
                  : []),
                ...(s.plazo ? ([["Plazo", s.plazo]] as const) : []),
                ...(seguro
                  ? []
                  : ([["Prefiere", s.prefiere ?? "Cualquiera"]] as const)),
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
              {!!s.puedes && (
                <p>
                  Puede pedir hasta <b>{pesos(s.puedes)}</b>.
                </p>
              )}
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

          {s.rechazo && (
            <Card className="gap-3 border-l-[6px] border-primary p-5">
              <h2 className="text-[22px]">Documento con 2 rechazos</h2>
              <p>
                La validación rechazó 2 veces el{" "}
                {s.rechazo.documento.toLowerCase()}.
              </p>
              <Filas
                filas={s.rechazo.intentos.map(
                  (x, i) => [`Intento ${i + 1}`, x] as const
                )}
              />
            </Card>
          )}

          {!!s.entidades?.length && (
            <Card className="gap-3 p-5">
              <h2 className="text-[22px]">Entidades consultadas</h2>
              <ul className="flex flex-col divide-y">
                {s.entidades.map((x, i) => (
                  <li
                    key={x.nombre}
                    className="flex flex-wrap items-center gap-3 py-3"
                  >
                    <div className="min-w-0 flex-1 basis-56">
                      <b className="block">
                        {x.nombre}
                        {x === credito && " · elegida"}
                      </b>
                      <span className="text-muted-foreground">
                        {x.estado === "Aprobó"
                          ? `${pesos(x.monto!)} · ${x.tasa!.toLocaleString("es-CO")} % E. A. · ${x.plazo}`
                          : (x.motivo ?? "Falta su respuesta")}
                      </span>
                      {x.estado === "Aprobó" && (
                        <span className="block text-muted-foreground">
                          Cuota de {pesos(x.cuota!)}
                          {!!s.ingresos &&
                            ` · ${Math.round((x.cuota! / s.ingresos) * 100)} % de sus ingresos${x.cuota! > s.ingresos * LIMITE_CUOTA ? ", pasa del 30 %" : ""}`}
                        </span>
                      )}
                    </div>
                    <Badge
                      variant={
                        x.estado === "Aprobó"
                          ? "success"
                          : x.estado === "Esperando"
                            ? "info"
                            : "secondary"
                      }
                    >
                      {x.estado}
                    </Badge>
                    {gestiona && !terminada && s.etapa === 1 && !s.falta && (
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Registrar la respuesta de ${x.nombre}`}
                        onClick={() => {
                          setCual(i)
                          setVentana("entidad")
                        }}
                      >
                        {x.estado === "Esperando" ? "Registrar" : "Corregir"}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              {s.vence && (
                <p className="text-sm text-muted-foreground">
                  Las opciones valen hasta el{" "}
                  {new Date(`${s.vence}T00:00`).toLocaleDateString("es-CO", {
                    dateStyle: "long",
                  })}
                  .
                </p>
              )}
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
              {ventana === "consultar" && (
                <Field>
                  <Label htmlFor="nombre">Entidad</Label>
                  <Input id="nombre" name="nombre" />
                </Field>
              )}
              {ventana === "entidad" && s.entidades?.[cual] && (
                <RespuestaEntidad x={s.entidades[cual]} plazo={s.plazo} />
              )}
              {ventana === "enviar" && (
                <>
                  <Filas
                    filas={opcionesCredito.map(
                      (x) =>
                        [
                          x.nombre,
                          `${pesos(x.monto!)} · cuota ${pesos(x.cuota!)}`,
                        ] as const
                    )}
                  />
                  <Field>
                    <Label htmlFor="vence">Valen hasta</Label>
                    <Input
                      id="vence"
                      name="vence"
                      type="date"
                      defaultValue={s.vence}
                    />
                  </Field>
                </>
              )}
              {ventana === "ninguna" && (
                <>
                  <Field>
                    <Label htmlFor="motivo">Motivo que verá el cliente</Label>
                    <Textarea id="motivo" name="motivo" rows={3} />
                  </Field>
                  <Field>
                    <Label htmlFor="puedes">
                      Monto que sí le prestan (opcional)
                    </Label>
                    <Input id="puedes" name="puedes" inputMode="numeric" />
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
