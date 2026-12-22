"use client"

/* Mensajes de los clientes con su asesor. */
import { MessageCircle } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { Etiqueta, MensajeError } from "@/components/panel/campo"
import {
  Alternar,
  VentanaConfig,
} from "@/components/panel/configuracion-partes"
import {
  Bandeja,
  Burbuja,
  CabeceraChat,
  ConversacionesCabecera,
  FilaBandeja,
  Hilo,
} from "@/components/panel/conversaciones-partes"
import { EmptyState } from "@/components/panel/empty-state"
import { llano } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Field, Label, Select } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { clientes, permisosClientes } from "@/lib/clientes"
import { configuracion, habiles } from "@/lib/configuracion"
import {
  asignarConversacion,
  cerrarConversacion,
  cierreDe,
  conNombre,
  conversaciones,
  cuando,
  estadoDe,
  momentoDe,
  permisosConversaciones,
  quedan,
  RAPIDAS,
  reabrirConversacion,
  responder,
  sinResponder,
  ultimo,
  type Conversacion,
} from "@/lib/conversaciones"
import { asesoresDe } from "@/lib/inmuebles"
import { nombreDeSesion, useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

const SIN_ESPACIO = "No pudimos guardar: el navegador no tiene espacio."

type Filtro = "pendientes" | "mias" | "todas" | "cerradas"

export function ConversacionesView() {
  const id = useSearchParams().get("id") ?? ""
  return <Mensajes key={id} inicial={id} />
}

function Mensajes({ inicial }: { inicial: string }) {
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosConversaciones(yo, puede)
  const todas = conversaciones.useValor()
  /* Los plazos cambian el estado de cada conversación. */
  configuracion.useValor()
  const [elegido, setFiltro] = useState<Filtro>(
    inicial ? "todas" : "pendientes"
  )
  const [buscar, setBuscar] = useState("")
  const [abierta, setAbierta] = useState(inicial)
  const [aviso, setAviso] = useState("")

  if (!permisos.seccion) return <SinPermiso seccion="Conversaciones" />

  const suyas = todas
    .filter(permisos.ver)
    .sort((a, b) =>
      (ultimo(b)?.fecha ?? "").localeCompare(ultimo(a)?.fecha ?? "")
    )
  const pendientes = suyas.filter(sinResponder)
  const reglas: Record<Filtro, (c: Conversacion) => boolean> = {
    pendientes: sinResponder,
    mias: (c) => c.asesor === yo?.id,
    todas: () => true,
    cerradas: (c) => !!cierreDe(c),
  }
  const buscado = llano(buscar.trim())
  const visibles = suyas.filter(
    (c) =>
      /* La que está abierta no se va de la lista al responderla. */
      (reglas[elegido](c) || c.id === abierta) &&
      llano(
        `${c.cliente} ${c.tema} ${c.mensajes.map((m) => m.texto).join(" ")}`
      ).includes(buscado)
  )
  const actual = visibles.find((c) => c.id === abierta) ?? visibles[0]

  function filtrar(f: Filtro) {
    setFiltro(f)
    setAbierta("")
    setAviso("")
  }

  return (
    <>
      <ConversacionesCabecera actual="/conversaciones" />
      {!suyas.length ? (
        <EmptyState icon={MessageCircle} title="Todavía no hay conversaciones">
          Cuando un cliente pida hablar con un asesor, lo verás aquí con un
          aviso.
        </EmptyState>
      ) : (
        <>
          <Alternar<Filtro>
            label="Qué conversaciones se ven"
            valor={elegido}
            onChange={filtrar}
            opciones={[
              ["pendientes", `Sin responder · ${pendientes.length}`],
              ...(permisos.todas ? ([["mias", "Mías"]] as const) : []),
              ["todas", "Todas"],
              ["cerradas", "Cerradas"],
            ]}
          />
          {aviso && <Alert variant="success">{aviso}</Alert>}
          {elegido === "pendientes" && !visibles.length && !buscado ? (
            <EmptyState
              icon={MessageCircle}
              title="No tienes conversaciones sin responder"
              actions={
                <Button onClick={() => filtrar("todas")}>Ver todas</Button>
              }
            >
              Cuando un cliente escriba, lo verás aquí con un aviso. Las que ya
              respondiste siguen en «Todas».
            </EmptyState>
          ) : (
            <Bandeja
              buscar={buscar}
              placeholder="Buscar conversación"
              onBuscar={setBuscar}
              vacio="No hay conversaciones aquí."
              abierta={!!actual && abierta === actual.id}
              lista={visibles.map((c) => {
                const estado = estadoDe(c)
                const m = ultimo(c)
                return (
                  <FilaBandeja
                    key={c.id}
                    nombre={c.cliente}
                    hora={m ? cuando(m.fecha) : ""}
                    texto={m?.texto ?? ""}
                    actual={c.id === actual?.id}
                    onElegir={() => {
                      setAbierta(c.id)
                      setAviso("")
                    }}
                  >
                    <Badge variant={estado.variante}>{estado.texto}</Badge>
                    {(quedan(c) ?? 1) <= 0 && (
                      <Badge variant="destructive">Atrasada</Badge>
                    )}
                  </FilaBandeja>
                )
              })}
            >
              {actual && (
                <Chat
                  key={actual.id}
                  c={actual}
                  onVolver={() => setAbierta("")}
                  onListo={(texto) => {
                    setAbierta(actual.id)
                    setAviso(texto)
                  }}
                />
              )}
            </Bandeja>
          )}
        </>
      )}
    </>
  )
}

const POR = {
  equipo: "Resuelta por el equipo",
  cliente: "Cerrada por la persona",
  sola: "Cerrada sola",
}

function Chat({
  c,
  onVolver,
  onListo,
}: {
  c: Conversacion
  onVolver: () => void
  onListo: (aviso: string) => void
}) {
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosConversaciones(yo, puede)
  const { ver } = permisosClientes(yo, puede)
  const persona = clientes
    .useValor()
    .find((x) => x.clave === c.cliente && ver(x))
  const asesor = usuarios.useValor().find((u) => u.id === c.asesor)
  const [texto, setTexto] = useState("")
  const [error, setError] = useState("")
  const [ventana, setVentana] = useState<"asignar" | "rapida">()

  const cierre = cierreDe(c)
  const responde = permisos.responder(c)
  const faltan = quedan(c)
  const nombre = c.cliente.split(" ")[0]
  const { chat } = configuracion.leer().plazos

  function enviar() {
    if (!texto.trim()) return setError("Escribe tu respuesta.")
    if (!yo || !responder(c.id, yo, texto.trim())) return setError(SIN_ESPACIO)
    setTexto("")
    onListo("")
  }
  const guardar = (listo: boolean, aviso: string) =>
    listo ? onListo(aviso) : setError(SIN_ESPACIO)

  return (
    <>
      <CabeceraChat
        nombre={c.cliente}
        detalle={`${c.tema} · asesor: ${asesor ? nombreCompleto(asesor) : "sin asignar"}`}
        onVolver={onVolver}
      >
        {responde && !cierre && !sinResponder(c) && (
          <Button
            size="sm"
            onClick={() =>
              guardar(
                cerrarConversacion(c.id, nombreDeSesion()),
                "Marcamos la conversación como resuelta."
              )
            }
          >
            Marcar como resuelta
          </Button>
        )}
        {responde && cierre && (
          <Button
            size="sm"
            onClick={() =>
              guardar(
                reabrirConversacion(c.id, nombreDeSesion()),
                "Reabrimos la conversación. Sigue con el mismo asesor."
              )
            }
          >
            Reabrir
          </Button>
        )}
        {permisos.asignar && !cierre && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setVentana("asignar")}
          >
            Asignar
          </Button>
        )}
        {persona && (
          <Link
            href={`/clientes/ficha?id=${persona.id}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Ver cliente
          </Link>
        )}
      </CabeceraChat>

      <Hilo cuantos={c.mensajes.length}>
        {c.mensajes.map((m, n) =>
          m.de === "aviso" ? (
            <p
              key={n}
              className="max-w-[85%] self-center text-center text-sm text-muted-foreground"
            >
              {m.texto} {momentoDe(m.fecha)}
            </p>
          ) : (
            <Burbuja
              key={n}
              lado={m.de === "equipo" ? "derecha" : "izquierda"}
              oscura={m.de === "equipo"}
              firma={`${m.de === "equipo" ? m.quien : m.quien.split(" ")[0]} · ${momentoDe(m.fecha)}`}
            >
              {m.texto}
            </Burbuja>
          )
        )}
        {!cierre && c.mensajes.at(-1)?.de === "equipo" && (
          <p className="self-center text-center text-sm text-muted-foreground">
            {nombre} recibe un aviso por notificación y correo.
          </p>
        )}
      </Hilo>

      <div className="flex flex-col gap-3 border-t border-border p-4">
        {cierre ? (
          <p className="text-sm text-muted-foreground">
            <b className="text-foreground">{POR[cierre.por]}</b>
            {cierre.por === "sola" &&
              ` después de ${chat[0]} días sin mensajes`}{" "}
            ·{" "}
            {cierre.calificacion
              ? `calificación ${cierre.calificacion} de 5`
              : "sin calificación"}
          </p>
        ) : (
          <>
            {faltan !== undefined && (
              <p className="text-sm text-muted-foreground">
                {faltan > 0
                  ? `${faltan === 1 ? "Queda" : "Quedan"} ${habiles(faltan)} para responder. Después pasa a otro asesor.`
                  : "Se venció el plazo para responder. Pasa a otro asesor y se avisa al administrador."}
              </p>
            )}
            <div className="flex flex-wrap gap-2.5">
              {c.caso && (
                <Link
                  href={c.caso.href}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  {c.caso.texto}
                </Link>
              )}
              {responde && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setVentana("rapida")}
                >
                  Respuesta rápida
                </Button>
              )}
            </div>
            {responde && (
              <form
                noValidate
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  enviar()
                }}
              >
                <div className="flex items-end gap-3 max-sm:flex-col">
                  <Textarea
                    aria-label="Tu respuesta"
                    aria-invalid={!!error || undefined}
                    aria-describedby="respuesta-error"
                    placeholder="Escribe tu respuesta"
                    rows={2}
                    value={texto}
                    onChange={(e) => {
                      setTexto(e.target.value)
                      setError("")
                    }}
                  />
                  <Button type="submit">Enviar</Button>
                </div>
                <MensajeError id="respuesta-error">{error}</MensajeError>
              </form>
            )}
          </>
        )}
      </div>

      {ventana === "asignar" && (
        <Asignar
          c={c}
          onCerrar={() => setVentana(undefined)}
          onListo={(aviso) => {
            setVentana(undefined)
            onListo(aviso)
          }}
        />
      )}
      {ventana === "rapida" && (
        <Rapida
          nombre={c.cliente}
          onCerrar={() => setVentana(undefined)}
          onUsar={(t) => {
            setVentana(undefined)
            setError("")
            setTexto(t)
          }}
        />
      )}
    </>
  )
}

function Asignar({
  c,
  onCerrar,
  onListo,
}: {
  c: Conversacion
  onCerrar: () => void
  onListo: (aviso: string) => void
}) {
  const equipo = asesoresDe(usuarios.useValor()).filter(
    (u) => u.id !== c.asesor
  )
  const hoy = usuarios.useValor().find((u) => u.id === c.asesor)
  const [nuevo, setNuevo] = useState(equipo[0]?.id ?? "")
  const [nota, setNota] = useState("")
  return (
    <VentanaConfig
      titulo="Asignar la conversación"
      descripcion={`${c.cliente} · ${c.tema}. ${hoy ? `Hoy la atiende ${nombreCompleto(hoy)}.` : "Hoy nadie la atiende."}`}
      boton="Asignar"
      sinMotivo={!hoy}
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        const u = equipo.find((x) => x.id === nuevo)
        if (!u) return "No hay otra persona activa que pueda atenderla."
        if (
          !asignarConversacion(
            c.id,
            nombreDeSesion(),
            u,
            (hoy ? motivo : nota).trim()
          )
        )
          return SIN_ESPACIO
        onListo(
          `Ahora la atiende ${nombreCompleto(u)}. (Modo de prueba: no se envían avisos.)`
        )
      }}
    >
      <Field>
        <Label htmlFor="cv-asesor">Asesor responsable</Label>
        <Select
          id="cv-asesor"
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value)}
        >
          {equipo.map((u) => (
            <option key={u.id} value={u.id}>
              {nombreCompleto(u)}
            </option>
          ))}
        </Select>
      </Field>
      {!hoy && (
        <Field>
          <Label htmlFor="cv-nota">
            <Etiqueta texto="Nota interna (opcional)" />
          </Label>
          <Textarea
            id="cv-nota"
            rows={2}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />
        </Field>
      )}
      <Alert variant="info">
        La persona asignada recibe un aviso. El cliente no ve el motivo.
      </Alert>
    </VentanaConfig>
  )
}

function Rapida({
  nombre,
  onCerrar,
  onUsar,
}: {
  nombre: string
  onCerrar: () => void
  onUsar: (texto: string) => void
}) {
  const [elegida, setElegida] = useState(RAPIDAS[0].titulo)
  const texto = conNombre(
    RAPIDAS.find((r) => r.titulo === elegida)!.texto,
    nombre
  )
  return (
    <VentanaConfig
      titulo="Respuesta rápida"
      descripcion="Elige un texto y edítalo antes de enviarlo."
      boton="Usar este texto"
      sinMotivo
      onCerrar={onCerrar}
      onGuardar={() => {
        onUsar(texto)
        return undefined
      }}
    >
      <RadioGroup
        aria-label="Respuestas"
        className="gap-0"
        value={elegida}
        onValueChange={(v) => setElegida(v as string)}
      >
        {RAPIDAS.map((r) => (
          <label
            key={r.titulo}
            className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-border py-2.5 text-sm last:border-0"
          >
            <RadioGroupItem value={r.titulo} />
            <b>{r.titulo}</b>
          </label>
        ))}
      </RadioGroup>
      <div className="flex flex-col gap-1 rounded-lg bg-muted p-3.5 text-sm">
        <b>Vista previa</b>
        <span aria-live="polite">{texto}</span>
      </div>
    </VentanaConfig>
  )
}
