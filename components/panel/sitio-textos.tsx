"use client"

/* Todos los textos del sitio en español e inglés. */
import { Languages } from "lucide-react"
import { useState } from "react"

import { Etiqueta } from "@/components/panel/campo"
import { Filtro } from "@/components/panel/clientes-view"
import {
  Alternar,
  VentanaConfig,
} from "@/components/panel/configuracion-partes"
import { EmptyState } from "@/components/panel/empty-state"
import { llano } from "@/components/panel/publicacion-trazabilidad"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { SitioCabecera } from "@/components/panel/sitio-partes"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, Input, Label } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { useSesion } from "@/lib/session"
import {
  editado,
  guardarTextos,
  permisosSitio,
  SIN_ESPACIO,
  sinTraducir,
  textosSitio,
  traduccionDe,
  type Traduccion,
} from "@/lib/sitio"
import { TEXTOS, type Texto } from "@/lib/sitio-paginas"

const POR_PAGINA = 10
type Vista = "todos" | "sin" | "editados"

export function SitioTextos() {
  const { puede } = useSesion()
  const permisos = permisosSitio(puede)
  const guardados = textosSitio.useValor()
  const [vista, setVista] = useState<Vista>("todos")
  const [buscar, setBuscar] = useState("")
  const [pagina, setPagina] = useState("")
  const [hoja, setHoja] = useState(0)
  const [abierto, setAbierto] = useState<Texto>()
  /* Traducciones escritas que todavía no se guardan. */
  const [nuevas, setNuevas] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState("")
  const [error, setError] = useState("")

  if (!permisos.textos) return <SinPermiso seccion="Sitio web" />

  const faltan = TEXTOS.filter((t) => sinTraducir(t, guardados))
  const editados = TEXTOS.filter((t) => editado(t, guardados))
  const buscado = llano(buscar.trim())
  const filtrados = { todos: TEXTOS, sin: faltan, editados }[vista].filter(
    (t) => {
      const { es, en } = traduccionDe(t, guardados)
      return (
        (!pagina || t.pagina === pagina) &&
        llano(`${t.donde} ${t.clave} ${es} ${en}`).includes(buscado)
      )
    }
  )
  const hojas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const actual = Math.min(hoja, hojas - 1)
  const visibles = filtrados.slice(
    actual * POR_PAGINA,
    (actual + 1) * POR_PAGINA
  )
  const traduciendo = vista === "sin" && permisos.publicar
  const escritas = faltan.filter((t) => nuevas[t.clave]?.trim())

  const alInicio = <T,>(poner: (v: T) => void) => {
    return (v: T) => {
      poner(v)
      setHoja(0)
      setAviso("")
    }
  }
  const verTodos = () => {
    setVista("todos")
    setBuscar("")
    setPagina("")
    setHoja(0)
  }

  function guardarNuevas() {
    const n = escritas.length
    const listo = guardarTextos(
      n === 1 ? "Tradujo un texto" : `Tradujo ${n} textos`,
      escritas.map((texto) => ({
        texto,
        ahora: {
          es: traduccionDe(texto, guardados).es,
          en: nuevas[texto.clave].trim(),
        },
      }))
    )
    if (!listo) return setError(SIN_ESPACIO)
    setNuevas({})
    setError("")
    setAviso(
      n === 1 ? "Guardamos la traducción." : `Guardamos ${n} traducciones.`
    )
  }

  return (
    <>
      <SitioCabecera actual="/sitio-web/textos" />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      {!permisos.publicar && (
        <Alert variant="info">
          Puedes consultar los textos. Para guardarlos necesitas también el
          permiso de publicar los cambios del sitio.
        </Alert>
      )}
      <Alternar
        label="Qué textos ver"
        valor={vista}
        onChange={alInicio(setVista)}
        opciones={[
          ["todos", `Todos · ${TEXTOS.length}`],
          ["sin", `Sin traducir · ${faltan.length}`],
          ["editados", `Editados · ${editados.length}`],
        ]}
      />
      {vista === "sin" && !faltan.length ? (
        <EmptyState
          icon={Languages}
          title="No falta ningún texto por traducir"
          actions={<Button onClick={verTodos}>Ver todos los textos</Button>}
        >
          Cuando se agreguen textos nuevos al sitio aparecerán aquí.
        </EmptyState>
      ) : vista === "editados" && !editados.length ? (
        <EmptyState
          icon={Languages}
          title="Todavía no hay textos editados"
          actions={<Button onClick={verTodos}>Ver todos los textos</Button>}
        >
          Aquí quedan los que cambies frente al texto original.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Input
              type="search"
              aria-label="Buscar textos"
              placeholder="Buscar por texto o clave"
              className="h-9 w-full sm:w-auto sm:flex-1"
              value={buscar}
              onChange={(e) => alInicio(setBuscar)(e.target.value)}
            />
            <Filtro
              label="Página"
              todos="Todas las páginas"
              valor={pagina}
              opciones={[...new Set(TEXTOS.map((t) => t.pagina))].map((x) => [
                x,
                x,
              ])}
              onChange={alInicio(setPagina)}
            />
          </div>
          {vista === "sin" && (
            <Alert variant="info">
              Mientras un texto no tenga traducción, el sitio en inglés lo
              muestra en español.
            </Alert>
          )}
          <Table label="Textos del sitio">
            <TableHeader>
              <TableRow>
                <TableHead>Dónde aparece</TableHead>
                <TableHead>Español</TableHead>
                <TableHead>Inglés</TableHead>
                {!traduciendo && permisos.publicar && (
                  <TableHead>
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibles.map((t) => {
                const { es, en } = traduccionDe(t, guardados)
                return (
                  <TableRow key={t.clave}>
                    <TableCell>
                      <b className="block">{t.donde}</b>
                      <span className="text-muted-foreground">{t.clave}</span>
                    </TableCell>
                    <TableCell className="min-w-64 whitespace-normal">
                      {es}
                    </TableCell>
                    <TableCell className="min-w-64 whitespace-normal">
                      {traduciendo ? (
                        <Input
                          aria-label={`Inglés de: ${es}`}
                          placeholder="Escribe en inglés"
                          value={nuevas[t.clave] ?? ""}
                          onChange={(e) => {
                            setAviso("")
                            setNuevas({ ...nuevas, [t.clave]: e.target.value })
                          }}
                        />
                      ) : (
                        en || <Badge variant="info">Sin traducir</Badge>
                      )}
                    </TableCell>
                    {!traduciendo && permisos.publicar && (
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Editar: ${es}`}
                          onClick={() => {
                            setAviso("")
                            setAbierto(t)
                          }}
                        >
                          Editar
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
              {!visibles.length && (
                <TableRow>
                  <TableCell colSpan={4}>
                    No hay textos con esos filtros.{" "}
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => {
                        setBuscar("")
                        setPagina("")
                      }}
                    >
                      Quitar filtros
                    </Button>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Mostrando {visibles.length} de {filtrados.length}{" "}
              {filtrados.length === 1 ? "texto" : "textos"}
            </p>
            {hojas > 1 && (
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={actual === 0}
                  onClick={() => setHoja(actual - 1)}
                >
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={actual >= hojas - 1}
                  onClick={() => setHoja(actual + 1)}
                >
                  Siguiente
                </Button>
              </div>
            )}
          </div>
          {traduciendo && (
            <div className="flex flex-col gap-3">
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-3">
                <Button
                  variant="outline"
                  disabled={!escritas.length}
                  onClick={() => setNuevas({})}
                >
                  Descartar
                </Button>
                <Button disabled={!escritas.length} onClick={guardarNuevas}>
                  Guardar traducciones
                </Button>
              </div>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            Lo que guardes se ve en el sitio en máximo 5 minutos. Las fotos y el
            orden de las secciones se cambian en Páginas.
          </p>
        </>
      )}
      {abierto && (
        <EditarTexto
          t={abierto}
          antes={traduccionDe(abierto, guardados)}
          onCerrar={() => setAbierto(undefined)}
          onListo={() => {
            setAbierto(undefined)
            setAviso("Publicamos el texto.")
          }}
        />
      )}
    </>
  )
}

function EditarTexto({
  t,
  antes,
  onListo,
  onCerrar,
}: {
  t: Texto
  antes: Traduccion
  onListo: () => void
  onCerrar: () => void
}) {
  const [es, setEs] = useState(antes.es)
  const [en, setEn] = useState(antes.en)
  const cambioEs = es.trim() !== antes.es
  return (
    <VentanaConfig
      titulo="Editar texto"
      descripcion={`${t.donde} · ${t.clave}`}
      boton="Guardar y publicar"
      /* Traducir por primera vez no cambia nada de lo guardado. */
      sinMotivo={!cambioEs && !antes.en}
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        const ahora = { es: es.trim(), en: en.trim() }
        if (!ahora.es) return "Escribe el texto en español."
        if (!cambioEs && ahora.en === antes.en) return "No has cambiado nada."
        if (!guardarTextos("Cambió un texto", [{ texto: t, ahora }], motivo))
          return SIN_ESPACIO
        onListo()
      }}
    >
      {(
        [
          ["tx-es", "Español", es, setEs],
          ["tx-en", "Inglés (opcional)", en, setEn],
        ] as const
      ).map(([id, label, valor, poner]) => (
        <Field key={id}>
          <Label htmlFor={id}>
            <Etiqueta texto={label} />
          </Label>
          <Textarea
            id={id}
            rows={3}
            value={valor}
            onChange={(e) => poner(e.target.value)}
          />
          <span className="text-sm text-muted-foreground">
            {valor.length} caracteres
          </span>
        </Field>
      ))}
      {cambioEs && antes.en && en.trim() === antes.en && (
        <Alert variant="info">
          Cambiaste el español. Revisa si el inglés sigue diciendo lo mismo.
        </Alert>
      )}
      <div className="flex items-center justify-between gap-4 text-sm">
        <div>
          <b className="block">Texto original</b>
          <span className="text-muted-foreground">{t.valor}</span>
        </div>
        <Button
          type="button"
          variant="link"
          size="sm"
          disabled={es === t.valor && en === t.en}
          onClick={() => {
            setEs(t.valor)
            setEn(t.en)
          }}
        >
          Volver al original
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Se ve en el sitio en máximo 5 minutos.
      </p>
    </VentanaConfig>
  )
}
