"use client"

/* Instrucciones y reglas que sigue el asistente de IA, y quién las cambió. */
import { History, ListChecks } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { VentanaConfig } from "@/components/panel/configuracion-partes"
import { ConversacionesCabecera } from "@/components/panel/conversaciones-partes"
import { EmptyState } from "@/components/panel/empty-state"
import { aRegistro, Linea } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Label, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { Tip } from "@/components/ui/tooltip"
import {
  asistente,
  chats,
  crearRegla,
  LARGO_INSTRUCCIONES,
  LARGO_REGLA,
  type Asistente,
  type Regla,
} from "@/lib/asistente-ia"
import { cuando, permisosConversaciones } from "@/lib/conversaciones"
import {
  ajustesDe,
  anotarAjuste,
  historialAjustes,
} from "@/lib/historial-ajustes"
import { nombreDeSesion, useSesion } from "@/lib/session"

const SIN_ESPACIO = "No pudimos guardar: el navegador no tiene espacio."
const enlace =
  "text-sm font-semibold underline underline-offset-4 hover:text-muted-foreground"
const estado = (r: Pick<Regla, "activa">) => (r.activa ? "Activa" : "Apagada")

/** Guarda y anota. Devuelve el error, si lo hay. */
function guardar(
  cambio: Partial<Asistente>,
  accion: string,
  campos: [campo: string, despues: string, antes: string][],
  motivo: string
) {
  return asistente.guardar({ ...asistente.leer(), ...cambio }) &&
    anotarAjuste("asistente", nombreDeSesion(), accion, campos, motivo)
    ? undefined
    : SIN_ESPACIO
}

type Ventana = "instrucciones" | "nueva" | "editar" | "borrar"

export function ConversacionesReglas() {
  const pedida = useSearchParams().get("id") ?? ""
  return <Reglas key={pedida} pedida={pedida} />
}

function Reglas({ pedida }: { pedida: string }) {
  const { usuario, puede } = useSesion()
  const permisos = permisosConversaciones(usuario, puede)
  const { instrucciones, reglas } = asistente.useValor()
  const [borrador, setBorrador] = useState<string>()
  const [ventana, setVentana] = useState<Ventana | undefined>(
    pedida ? "editar" : undefined
  )
  const [id, setId] = useState(pedida)
  const [aviso, setAviso] = useState("")

  if (!permisos.asistente && !permisos.reglas)
    return <SinPermiso seccion="Asistente de IA" />

  const texto = borrador ?? instrucciones
  const regla = reglas.find((r) => r.id === id)
  const abrir = (v: Ventana, r = "") => {
    setAviso("")
    setId(r)
    setVentana(v)
  }
  const cierre = {
    onCerrar: () => setVentana(undefined),
    onListo: (t: string) => {
      setVentana(undefined)
      setAviso(t)
    },
  }

  return (
    <>
      <ConversacionesCabecera actual="/conversaciones/reglas" />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <Card className="gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-[22px]">Instrucciones de la inmobiliaria</h2>
            <p id="ia-ayuda" className="text-muted-foreground">
              Escríbelas con tus palabras. El asistente las lee antes de cada
              respuesta.
            </p>
          </div>
          <Tip label="Trazabilidad">
            <Link
              href="/conversaciones/trazabilidad"
              aria-label="Trazabilidad"
              className={buttonVariants({ variant: "outline", size: "icon" })}
            >
              <History aria-hidden />
            </Link>
          </Tip>
        </div>
        <Textarea
          aria-label="Instrucciones de la inmobiliaria"
          aria-describedby="ia-ayuda"
          rows={7}
          maxLength={LARGO_INSTRUCCIONES}
          readOnly={!permisos.reglas}
          value={texto}
          onChange={(e) => setBorrador(e.target.value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">
            {texto.length} de {LARGO_INSTRUCCIONES} caracteres
          </span>
          {permisos.reglas ? (
            <Button
              disabled={texto.trim() === instrucciones.trim()}
              onClick={() => abrir("instrucciones")}
            >
              Guardar instrucciones
            </Button>
          ) : (
            <span className="text-sm text-muted-foreground">
              Tu tipo de usuario puede verlas, pero no cambiarlas.
            </span>
          )}
        </div>
      </Card>

      {reglas.length ? (
        <Card className="gap-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-[22px]">Reglas · {reglas.length}</h2>
              <p className="text-muted-foreground">
                Salen de las respuestas calificadas como malas, o las escribe el
                equipo. Solo se aplican las activas.
              </p>
            </div>
            {permisos.reglas && (
              <Button onClick={() => abrir("nueva")}>Nueva regla</Button>
            )}
          </div>
          <Table label="Reglas del asistente">
            <TableHeader>
              <TableRow>
                <TableHead>Regla</TableHead>
                <TableHead>Salió de</TableHead>
                <TableHead>Creada</TableHead>
                <TableHead>Estado</TableHead>
                {permisos.reglas && (
                  <TableHead>
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {reglas.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="min-w-72 font-semibold whitespace-normal">
                    {r.texto}
                  </TableCell>
                  <TableCell>
                    <Origen r={r} />
                  </TableCell>
                  <TableCell>{cuando(r.fecha)}</TableCell>
                  <TableCell>
                    <Badge variant={r.activa ? "success" : "secondary"}>
                      {estado(r)}
                    </Badge>
                  </TableCell>
                  {permisos.reglas && (
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Editar: ${r.texto}`}
                        onClick={() => abrir("editar", r.id)}
                      >
                        Editar
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <EmptyState
          icon={ListChecks}
          title="Todavía no hay reglas"
          actions={
            <>
              {permisos.reglas && (
                <Button onClick={() => abrir("nueva")}>Nueva regla</Button>
              )}
              {permisos.asistente && (
                <Link
                  href="/conversaciones/asistente"
                  className={buttonVariants({ variant: "outline" })}
                >
                  Calificar conversaciones
                </Link>
              )}
            </>
          }
        >
          Se crean al calificar mal una respuesta, o puedes escribirlas tú.
        </EmptyState>
      )}

      {ventana === "instrucciones" && (
        <VentanaConfig
          titulo="Guardar instrucciones"
          descripcion="El asistente las usa desde su próxima respuesta."
          onCerrar={cierre.onCerrar}
          onGuardar={(motivo) => {
            if (!texto.trim()) return "Escribe al menos una instrucción."
            const error = guardar(
              { instrucciones: texto.trim() },
              "Cambió las instrucciones",
              [["Instrucciones", texto.trim(), instrucciones]],
              motivo
            )
            if (error) return error
            setBorrador(undefined)
            cierre.onListo("Guardamos las instrucciones.")
          }}
        />
      )}
      {permisos.reglas && ventana === "nueva" && <Editar {...cierre} />}
      {permisos.reglas && ventana === "editar" && regla && (
        <Editar r={regla} onBorrar={() => abrir("borrar", id)} {...cierre} />
      )}
      {ventana === "borrar" && regla && (
        <VentanaConfig
          titulo="Eliminar regla"
          descripcion={`«${regla.texto}» El asistente deja de seguirla.`}
          boton="Eliminar"
          borrar
          onCerrar={cierre.onCerrar}
          onGuardar={(motivo) => {
            const error = guardar(
              { reglas: reglas.filter((r) => r.id !== regla.id) },
              "Eliminó una regla",
              [["Regla", "Eliminada", regla.texto]],
              motivo
            )
            if (error) return error
            cierre.onListo("Eliminamos la regla.")
          }}
        />
      )}
    </>
  )
}

function Origen({ r }: { r: Regla }) {
  const chat = chats.useValor().find((c) => c.id === r.chat)
  return (
    <span className="flex flex-col">
      {r.chat ? "Calificación" : "Equipo"}
      <span className="text-muted-foreground">
        {chat ? `Chat de ${chat.cliente}` : r.quien}
      </span>
    </span>
  )
}

function Editar({
  r,
  onBorrar,
  onListo,
  onCerrar,
}: {
  r?: Regla
  onBorrar?: () => void
  onListo: (aviso: string) => void
  onCerrar: () => void
}) {
  const [texto, setTexto] = useState(r?.texto ?? "")
  const [activa, setActiva] = useState(r?.activa ?? true)
  return (
    <VentanaConfig
      titulo={r ? "Editar regla" : "Nueva regla"}
      descripcion="Escribe lo que el asistente debe hacer o evitar."
      boton={r ? "Guardar cambios" : "Crear regla"}
      sinMotivo={!r}
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        const nuevo = texto.trim()
        if (nuevo.length < 10) return "Escribe la regla completa."
        if (!r) {
          if (!crearRegla(nuevo, nombreDeSesion())) return SIN_ESPACIO
          return void onListo("Creamos la regla. Ya está activa.")
        }
        const cambios = (
          [
            ["Regla", nuevo, r.texto],
            ["Estado", estado({ activa }), estado(r)],
          ] as [string, string, string][]
        ).filter(([, ahora, antes]) => ahora !== antes)
        if (!cambios.length) return "No has cambiado nada."
        const error = guardar(
          {
            reglas: asistente
              .leer()
              .reglas.map((x) =>
                x.id === r.id ? { ...x, texto: nuevo, activa } : x
              ),
          },
          "Modificó una regla",
          cambios,
          motivo
        )
        if (error) return error
        onListo("Guardamos la regla.")
      }}
    >
      <Field>
        <Label htmlFor="rg-texto">Regla</Label>
        <Textarea
          id="rg-texto"
          rows={3}
          maxLength={LARGO_REGLA}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      </Field>
      {r && (
        <>
          <Field>
            <Label htmlFor="rg-estado">Estado</Label>
            <Select
              id="rg-estado"
              value={estado({ activa })}
              onChange={(e) => setActiva(e.target.value === "Activa")}
            >
              <option value="Activa">Activa</option>
              <option value="Apagada">Apagada</option>
            </Select>
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <Origen r={r} />
            {r.chat && (
              <Link
                href={`/conversaciones/asistente?id=${r.chat}`}
                className={enlace}
              >
                Ver la conversación
              </Link>
            )}
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="self-start"
            onClick={onBorrar}
          >
            Eliminar regla
          </Button>
        </>
      )}
    </VentanaConfig>
  )
}

export function AsistenteTrazabilidad() {
  const { usuario, puede } = useSesion()
  const permisos = permisosConversaciones(usuario, puede)
  const eventos = ajustesDe(historialAjustes.useValor(), "asistente")
  if (!permisos.asistente && !permisos.reglas)
    return <SinPermiso seccion="Asistente de IA" />
  return (
    <Linea
      volver="/conversaciones/reglas"
      subtitulo="Reglas del asistente"
      deEjemplo={false}
      eventos={eventos.map(aRegistro).reverse()}
    />
  )
}
