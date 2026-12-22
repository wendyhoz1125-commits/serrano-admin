"use client"

/* Las instrucciones con las que la IA valida las publicaciones, por versiones. */
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import { Casilla, MensajeError } from "@/components/panel/campo"
import {
  Nota,
  SoloLectura,
  useGuardarConfig,
  type Pestana,
} from "@/components/panel/configuracion-partes"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Label } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { publicaciones } from "@/lib/casos"
import type { VersionIA } from "@/lib/configuracion"
import { EXCEPCIONES } from "@/lib/publicaciones"
import { useSesion } from "@/lib/session"
import { nombreCompleto } from "@/lib/usuarios"

const MAX = 4000
const fechaDe = (v: VersionIA) =>
  new Date(`${v.fecha}T00:00`).toLocaleDateString("es-CO", {
    dateStyle: "long",
  })

export function Validacion(p: Pestana) {
  return <Editor key={p.config.validacion.length} {...p} />
}

function Editor({ config, edita, onListo }: Pestana) {
  const versiones = config.validacion
  const actual = versiones.at(-1)!
  const siguiente = versiones.length + 1
  const guardarConfig = useGuardarConfig()
  const { usuario } = useSesion()
  const [texto, setTexto] = useState(actual.texto)
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState<string>()
  const [probando, setProbando] = useState(false)
  const [viendo, setViendo] = useState<number>()
  const cambiado = texto.trim() !== actual.texto

  function publicar(nuevo: string, porque: string) {
    if (nuevo.trim().length < 40)
      return setError("Escribe qué debe validar, con más detalle.")
    if (!porque.trim()) return setError("Escribe por qué haces el cambio.")
    const fallo = guardarConfig(
      {
        validacion: [
          ...versiones,
          {
            texto: nuevo.trim(),
            motivo: porque.trim(),
            quien: usuario ? nombreCompleto(usuario) : "Equipo Serrano",
            fecha: new Date().toLocaleDateString("sv-SE"),
          },
        ],
      },
      "Publicó instrucciones de validación",
      [["Versión en uso", `${siguiente}`, `${versiones.length}`]],
      porque
    )
    if (fallo) return setError(fallo)
    onListo(`La versión ${siguiente} ya está en uso.`)
  }

  const vista = viendo === undefined ? undefined : versiones[viendo]

  return (
    <>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[22px]">Qué debe validar</h2>
            <span className="flex items-center gap-2">
              Versión {versiones.length} <Badge variant="success">En uso</Badge>
            </span>
          </div>
          <Nota>
            Con estas instrucciones la IA decide. Si todo cumple, el propietario
            firma y se publica. Lo que no puede resolver llega a Excepciones.
          </Nota>
          <Field>
            <Label htmlFor="instrucciones">Instrucciones</Label>
            <Textarea
              id="instrucciones"
              rows={13}
              maxLength={MAX}
              readOnly={!edita}
              aria-describedby="instrucciones-ayuda"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value)
                setError(undefined)
                onListo("")
              }}
            />
            <span
              id="instrucciones-ayuda"
              className="text-sm text-muted-foreground"
            >
              {texto.length} de {MAX} caracteres
            </span>
          </Field>
          {edita && (
            <>
              {cambiado && (
                <CampoMotivo
                  id="motivo-ia"
                  value={motivo}
                  onChange={(v) => {
                    setMotivo(v)
                    setError(undefined)
                  }}
                />
              )}
              <MensajeError id="ia-error">{error}</MensajeError>
              <div className="flex flex-wrap gap-2.5">
                <Button
                  disabled={!cambiado}
                  onClick={() => publicar(texto, motivo)}
                >
                  Publicar versión {siguiente}
                </Button>
                <Button
                  variant="outline"
                  disabled={!cambiado}
                  onClick={() => setProbando(true)}
                >
                  Probar con ejemplos
                </Button>
                <Button
                  variant="outline"
                  disabled={!cambiado}
                  onClick={() => {
                    setTexto(actual.texto)
                    setMotivo("")
                    setError(undefined)
                  }}
                >
                  Descartar cambios
                </Button>
              </div>
            </>
          )}
        </Card>
        <Card className="gap-3 p-5">
          <h2 className="text-[22px]">Historial de versiones</h2>
          <ul className="flex flex-col divide-y">
            {versiones
              .map((v, n) => (
                <li
                  key={n}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1 basis-48">
                    <b className="block">Versión {n + 1}</b>
                    <span className="block">{v.motivo}</span>
                    <span className="text-sm text-muted-foreground">
                      {v.quien} · {fechaDe(v)}
                    </span>
                  </div>
                  {n === versiones.length - 1 ? (
                    <Badge variant="success">En uso</Badge>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Ver la versión ${n + 1}`}
                      onClick={() => setViendo(n)}
                    >
                      Ver
                    </Button>
                  )}
                </li>
              ))
              .reverse()}
          </ul>
        </Card>
      </div>
      {!edita && <SoloLectura />}

      <Dialog
        open={!!vista}
        onOpenChange={(abierto) => !abierto && setViendo(undefined)}
      >
        {vista && (
          <DialogContent
            title={`Versión ${viendo! + 1}`}
            description={`Publicada el ${fechaDe(vista)} por ${vista.quien}. ${vista.motivo}.`}
          >
            <p className="max-h-72 overflow-y-auto rounded-lg border border-border p-4 whitespace-pre-line">
              {vista.texto}
            </p>
            {edita && (
              <p className="text-sm text-muted-foreground">
                Si vuelves a usarla se guarda como versión {siguiente}. El
                historial no se borra.
              </p>
            )}
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cerrar
              </DialogClose>
              {edita && (
                <Button
                  onClick={() =>
                    publicar(vista.texto, `Volver a la versión ${viendo! + 1}`)
                  }
                >
                  Volver a usar esta versión
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {probando && (
        <Prueba
          version={siguiente}
          nuevas={texto
            .split("\n")
            .filter((l) => l.trim() && !actual.texto.includes(l.trim()))}
          onCerrar={() => setProbando(false)}
        />
      )}
    </>
  )
}

/* Los resultados son de ejemplo: la prueba real la hace la IA en el servidor. */
function Prueba({
  version,
  nuevas,
  onCerrar,
}: {
  version: number
  nuevas: string[]
  onCerrar: () => void
}) {
  const ejemplos = publicaciones
    .useValor()
    .filter((p) => p.tipo !== "Proyecto")
    .slice(0, 5)
  const [marcadas, setMarcadas] = useState(
    ejemplos.slice(0, 3).map((p) => p.id)
  )
  const [probadas, setProbadas] = useState<string[]>()
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent
        className="max-w-[760px]"
        title={`Probar la versión ${version} con ejemplos`}
        description="La prueba no cambia ninguna publicación ni le escribe a nadie."
      >
        <div role="group" aria-label="Ejemplos" className="flex flex-col gap-1">
          {ejemplos.map((p) => (
            <Casilla
              key={p.id}
              label={p.titulo}
              checked={marcadas.includes(p.id)}
              onChange={(si) =>
                setMarcadas(
                  si ? [...marcadas, p.id] : marcadas.filter((x) => x !== p.id)
                )
              }
            />
          ))}
        </div>
        {probadas && (
          <>
            <Table label="Resultado de la prueba">
              <TableHeader>
                <TableRow>
                  <TableHead>Publicación</TableHead>
                  <TableHead>En uso</TableHead>
                  <TableHead>En prueba</TableHead>
                  <TableHead>Resultado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ejemplos
                  .filter((p) => probadas.includes(p.id))
                  .map((p) => {
                    const hoy = p.excepcion
                      ? EXCEPCIONES[p.excepcion.tipo].titulo
                      : (p.mensaje ?? "Sin problemas")
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="whitespace-normal">
                          <b>{p.titulo}</b>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          {hoy}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          {hoy}
                          {nuevas.map((l) => (
                            <span key={l} className="block">
                              También revisa: {l.replace(/^-\s*/, "")}
                            </span>
                          ))}
                        </TableCell>
                        <TableCell>
                          <Badge variant={nuevas.length ? "info" : "brand"}>
                            {nuevas.length ? "Cambia" : "Igual"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
              </TableBody>
            </Table>
            <p className="text-sm text-muted-foreground">
              Modo de prueba: los resultados son de ejemplo.
            </p>
          </>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Volver a editar
          </DialogClose>
          <Button
            disabled={!marcadas.length}
            onClick={() => setProbadas(marcadas)}
          >
            {probadas ? "Probar de nuevo" : "Probar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
