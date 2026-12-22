"use client"

/* Lo que los clientes hablan con el asistente de IA, para calificarlo. */
import { Bot, Check, ThumbsDown, ThumbsUp } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { Casilla, Etiqueta } from "@/components/panel/campo"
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
import { Filas } from "@/components/panel/inmueble-cliente"
import { llano } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Field, Label, Select } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  asistente,
  calificar,
  chats,
  crearRegla,
  FALLAS,
  LARGO_REGLA,
  pregunta,
  sinCalificar,
  type Chat,
} from "@/lib/asistente-ia"
import { clientes, permisosClientes } from "@/lib/clientes"
import { cuando, momentoDe, permisosConversaciones } from "@/lib/conversaciones"
import { nombreDeSesion, useSesion } from "@/lib/session"

const SIN_ESPACIO = "No pudimos guardar: el navegador no tiene espacio."
const enlace =
  "cursor-pointer text-sm font-semibold underline underline-offset-4 hover:text-muted-foreground"

type Filtro = "todas" | "pendientes" | "calificadas"

export function ConversacionesAsistente() {
  const id = useSearchParams().get("id") ?? ""
  return <Chats key={id} inicial={id} />
}

function Chats({ inicial }: { inicial: string }) {
  const { usuario, puede } = useSesion()
  const permisos = permisosConversaciones(usuario, puede)
  const todos = chats.useValor()
  const [elegido, setFiltro] = useState<Filtro>("todas")
  const [buscar, setBuscar] = useState("")
  const [abierto, setAbierto] = useState(inicial)
  const [aviso, setAviso] = useState("")

  if (!permisos.asistente) return <SinPermiso seccion="Asistente de IA" />

  const pendientes = todos.filter((c) => sinCalificar(c) > 0)
  const buscado = llano(buscar.trim())
  const visibles = todos
    .filter(
      (c) =>
        (elegido === "todas" ||
          c.id === abierto ||
          sinCalificar(c) > 0 === (elegido === "pendientes")) &&
        llano(
          `${c.cliente} ${c.turnos.map((t) => t.texto).join(" ")}`
        ).includes(buscado)
    )
    .sort((a, b) =>
      (b.turnos.at(-1)?.fecha ?? "").localeCompare(a.turnos.at(-1)?.fecha ?? "")
    )
  const actual = visibles.find((c) => c.id === abierto) ?? visibles[0]

  return (
    <>
      <ConversacionesCabecera actual="/conversaciones/asistente" />
      {!todos.length ? (
        <EmptyState
          icon={Bot}
          title="Todavía no hay conversaciones con el asistente"
          actions={
            <Link
              href="/conversaciones/reglas"
              className={buttonVariants({ variant: "outline" })}
            >
              Ver las reglas del asistente
            </Link>
          }
        >
          Cuando un cliente le escriba, aquí verás lo que preguntó y podrás
          calificar cada respuesta.
        </EmptyState>
      ) : (
        <>
          <Alternar<Filtro>
            label="Qué chats se ven"
            valor={elegido}
            onChange={(f) => {
              setFiltro(f)
              setAbierto("")
              setAviso("")
            }}
            opciones={[
              ["todas", `Todas · ${todos.length}`],
              ["pendientes", `Sin calificar · ${pendientes.length}`],
              [
                "calificadas",
                `Calificadas · ${todos.length - pendientes.length}`,
              ],
            ]}
          />
          {aviso && <Alert variant="success">{aviso}</Alert>}
          <Bandeja
            buscar={buscar}
            placeholder="Buscar persona o pregunta"
            onBuscar={setBuscar}
            vacio="No hay chats aquí."
            abierta={!!actual && abierto === actual.id}
            lista={visibles.map((c) => {
              const n = sinCalificar(c)
              return (
                <FilaBandeja
                  key={c.id}
                  nombre={c.cliente}
                  hora={cuando(c.turnos.at(-1)?.fecha ?? "")}
                  texto={pregunta(c)}
                  actual={c.id === actual?.id}
                  onElegir={() => {
                    setAbierto(c.id)
                    setAviso("")
                  }}
                >
                  {n ? (
                    <Badge variant="info">{n} sin calificar</Badge>
                  ) : (
                    <Badge variant="success">Calificada</Badge>
                  )}
                </FilaBandeja>
              )
            })}
          >
            {actual && (
              <Conversacion
                key={actual.id}
                c={actual}
                califica={permisos.calificar}
                crea={permisos.reglas}
                onVolver={() => setAbierto("")}
                onListo={(texto) => {
                  setAbierto(actual.id)
                  setAviso(texto)
                }}
              />
            )}
          </Bandeja>
        </>
      )}
    </>
  )
}

function Conversacion({
  c,
  califica,
  crea,
  onVolver,
  onListo,
}: {
  c: Chat
  califica: boolean
  crea: boolean
  onVolver: () => void
  onListo: (aviso: string) => void
}) {
  const { usuario, puede } = useSesion()
  const { ver } = permisosClientes(usuario, puede)
  const persona = clientes
    .useValor()
    .find((x) => x.clave === c.cliente && ver(x))
  const { reglas } = asistente.useValor()
  /** Respuesta que se está calificando de nuevo. */
  const [cambia, setCambia] = useState<number>()
  const [mal, setMal] = useState<number>()
  const [error, setError] = useState("")
  const respuestas = c.turnos.filter((t) => t.de === "asistente").length
  const faltan = sinCalificar(c)

  function bien(n: number) {
    if (!calificar(c.id, n, { bien: true })) return setError(SIN_ESPACIO)
    setCambia(undefined)
    onListo("")
  }

  return (
    <>
      <CabeceraChat
        nombre={c.cliente}
        detalle={`${respuestas} ${respuestas === 1 ? "respuesta" : "respuestas"} · ${faltan ? `${faltan} sin calificar` : "todas calificadas"}`}
        onVolver={onVolver}
      >
        {persona && (
          <Link
            href={`/clientes/ficha?id=${persona.id}`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Ver cliente
          </Link>
        )}
      </CabeceraChat>
      <Hilo cuantos={c.turnos.length}>
        {c.turnos.map((t, n) => {
          if (t.de === "cliente")
            return (
              <Burbuja
                key={n}
                lado="izquierda"
                firma={`${c.cliente.split(" ")[0]} · ${momentoDe(t.fecha)}`}
              >
                {t.texto}
              </Burbuja>
            )
          const nota = t.calificacion
          const regla = reglas.find((r) => r.id === nota?.regla)
          return (
            <div key={n} className="flex flex-col items-end gap-2">
              <Burbuja
                lado="derecha"
                firma={`Asistente · ${momentoDe(t.fecha)}`}
              >
                {t.texto}
              </Burbuja>
              <div className="flex flex-wrap items-center justify-end gap-2.5 text-sm">
                {nota && cambia !== n ? (
                  <>
                    <Badge variant={nota.bien ? "success" : "info"}>
                      {nota.bien && <Check aria-hidden />}
                      {nota.bien ? "Bien" : "Mal"}
                    </Badge>
                    {nota.falla && (
                      <span className="text-muted-foreground">
                        {nota.falla}
                      </span>
                    )}
                    {regla && (
                      <Link
                        href={`/conversaciones/reglas?id=${regla.id}`}
                        className={enlace}
                      >
                        Ver la regla que se creó
                      </Link>
                    )}
                    {califica && (
                      <button
                        type="button"
                        className={enlace}
                        onClick={() => setCambia(n)}
                      >
                        Cambiar
                      </button>
                    )}
                  </>
                ) : califica ? (
                  <>
                    <span className="text-muted-foreground">
                      ¿Respondió bien?
                    </span>
                    <Button variant="outline" size="sm" onClick={() => bien(n)}>
                      <ThumbsUp aria-hidden />
                      Bien
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setMal(n)}
                    >
                      <ThumbsDown aria-hidden />
                      Mal
                    </Button>
                  </>
                ) : (
                  <span className="text-muted-foreground">Sin calificar</span>
                )}
              </div>
            </div>
          )
        })}
      </Hilo>
      {error && (
        <p role="alert" className="p-4 text-sm text-destructive">
          {error}
        </p>
      )}
      {mal !== undefined && (
        <CalificarMal
          c={c}
          turno={mal}
          crea={crea}
          onCerrar={() => setMal(undefined)}
          onListo={(texto) => {
            setMal(undefined)
            setCambia(undefined)
            onListo(texto)
          }}
        />
      )}
    </>
  )
}

function CalificarMal({
  c,
  turno,
  crea,
  onCerrar,
  onListo,
}: {
  c: Chat
  turno: number
  /** Puede escribir reglas del asistente. */
  crea: boolean
  onCerrar: () => void
  onListo: (aviso: string) => void
}) {
  const respuesta = c.turnos[turno]
  const antes = respuesta.calificacion
  const [falla, setFalla] = useState(antes?.falla ?? FALLAS[0])
  const [debio, setDebio] = useState(antes?.debio ?? "")
  const yaHay = asistente.useValor().reglas.some((r) => r.id === antes?.regla)
  const [regla, setRegla] = useState(crea && !yaHay)
  return (
    <VentanaConfig
      titulo="¿Qué falló en la respuesta?"
      descripcion={`${c.cliente} · ${momentoDe(respuesta.fecha)}`}
      boton="Guardar calificación"
      sinMotivo
      onCerrar={onCerrar}
      onGuardar={() => {
        const texto = debio.trim()
        if (regla && texto.length < 10)
          return "Escribe cómo debió responder, para crear la regla."
        const id = regla
          ? crearRegla(texto, nombreDeSesion(), c.id)
          : antes?.regla
        if (regla && !id) return SIN_ESPACIO
        if (
          !calificar(c.id, turno, {
            bien: false,
            falla,
            debio: texto || undefined,
            regla: id,
          })
        )
          return SIN_ESPACIO
        onListo(
          regla
            ? "Guardamos la calificación y creamos la regla. Ya está activa."
            : "Guardamos la calificación."
        )
      }}
    >
      <Filas
        filas={[
          ["Preguntó", c.turnos[turno - 1]?.texto],
          ["El asistente respondió", respuesta.texto],
        ]}
      />
      <Field>
        <Label htmlFor="cal-falla">Qué pasó</Label>
        <Select
          id="cal-falla"
          value={falla}
          onChange={(e) => setFalla(e.target.value)}
        >
          {FALLAS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </Select>
      </Field>
      <Field>
        <Label htmlFor="cal-debio">
          <Etiqueta
            texto={`Cómo debió responder${regla ? "" : " (opcional)"}`}
          />
        </Label>
        <Textarea
          id="cal-debio"
          rows={3}
          maxLength={LARGO_REGLA}
          value={debio}
          onChange={(e) => setDebio(e.target.value)}
        />
      </Field>
      {crea && !yaHay && (
        <Casilla
          label="Convertirlo en una regla del asistente"
          checked={regla}
          onChange={setRegla}
        />
      )}
    </VentanaConfig>
  )
}
