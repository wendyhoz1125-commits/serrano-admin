"use client"

/* Ciudades y zonas donde se puede publicar. */
import { useState } from "react"

import { Campo, Casilla } from "@/components/panel/campo"
import {
  Nota,
  SoloLectura,
  useGuardarConfig,
  VentanaConfig,
  type Pestana,
} from "@/components/panel/configuracion-partes"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import type { CiudadServicio, Zona } from "@/lib/configuracion"
import { inmuebles } from "@/lib/inmuebles"
import { proyectos } from "@/lib/proyectos"

const llano = (s: string) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase()
const cuantos = (n: number) => (n === 1 ? "1 inmueble" : `${n} inmuebles`)
const tipoDe = (z: Zona) => (z.rural ? "Rural" : "Urbana")

type Ventana =
  | { que: "ciudad" | "borrar-ciudad"; ciudad?: CiudadServicio }
  | { que: "zona" | "borrar-zona"; zona?: Zona }

export function Zonas({ config, edita, onListo }: Pestana) {
  const { ciudades } = config
  const lugares = [
    ...inmuebles.useValor().map((i) => ({ ciudad: i.ciudad, zona: i.zona })),
    ...proyectos.useValor().map((p) => ({ ciudad: p.ciudad, zona: p.barrio })),
  ]
  const [elegida, setElegida] = useState(ciudades[0]?.nombre)
  const [ventana, setVentana] = useState<Ventana>()
  const guardarConfig = useGuardarConfig()
  const actual = ciudades.find((c) => c.nombre === elegida) ?? ciudades[0]
  const usos = (ciudad: string, zona?: string) =>
    lugares.filter((l) => l.ciudad === ciudad && (!zona || l.zona === zona))
      .length

  const terminar = (error: string | undefined, aviso: string) => {
    if (error) return error
    onListo(aviso)
    setVentana(undefined)
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-4xl flex-1 basis-80">
          <Nota>
            Los clientes eligen la ciudad y la zona al publicar. Una ciudad
            inactiva deja de aparecer. Donde ofrecemos fotógrafo, el propietario
            puede pedir la sesión de fotos gratis.
          </Nota>
        </div>
        {edita && (
          <Button onClick={() => setVentana({ que: "ciudad" })}>
            Nueva ciudad
          </Button>
        )}
      </div>
      <Table label="Ciudades">
        <TableHeader>
          <TableRow>
            <TableHead>Ciudad</TableHead>
            <TableHead>Zonas</TableHead>
            <TableHead>Inmuebles</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Fotógrafo</TableHead>
            <TableHead>
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ciudades.map((c) => (
            <TableRow key={c.nombre}>
              <TableCell>
                <b>{c.nombre}</b>
              </TableCell>
              <TableCell>{c.zonas.length}</TableCell>
              <TableCell>{usos(c.nombre)}</TableCell>
              <TableCell>
                <Badge variant={c.activa ? "success" : "secondary"}>
                  {c.activa ? "Activa" : "Inactiva"}
                </Badge>
              </TableCell>
              <TableCell>{c.fotografo ? "Lo ofrecemos" : "No"}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Ver zonas de ${c.nombre}`}
                    aria-pressed={c === actual}
                    onClick={() => setElegida(c.nombre)}
                  >
                    Ver zonas
                  </Button>
                  {edita && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Modificar ${c.nombre}`}
                        onClick={() => setVentana({ que: "ciudad", ciudad: c })}
                      >
                        Modificar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Borrar ${c.nombre}`}
                        onClick={() =>
                          setVentana({ que: "borrar-ciudad", ciudad: c })
                        }
                      >
                        Borrar
                      </Button>
                    </>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {actual && (
        <Card className="gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[22px]">Zonas de {actual.nombre}</h2>
            {edita && (
              <Button
                variant="outline"
                onClick={() => setVentana({ que: "zona" })}
              >
                Nueva zona
              </Button>
            )}
          </div>
          <Nota>
            En una zona rural la comisión es menor.
            {edita && " Pulsa una zona para modificarla."}
          </Nota>
          {actual.zonas.length === 0 && (
            <p>Todavía no hay zonas: nadie puede publicar en esta ciudad.</p>
          )}
          <ul className="flex flex-wrap gap-2">
            {actual.zonas.map((z) => {
              const texto = (
                <>
                  {z.nombre}
                  {z.rural && <Badge>Rural</Badge>}
                </>
              )
              return (
                <li key={z.nombre}>
                  {edita ? (
                    <Button
                      variant="outline"
                      aria-label={`Modificar ${z.nombre}`}
                      onClick={() => setVentana({ que: "zona", zona: z })}
                    >
                      {texto}
                    </Button>
                  ) : (
                    <span className="flex h-8 items-center gap-2 rounded-lg border border-border px-2.5 text-sm">
                      {texto}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </Card>
      )}
      {!edita && <SoloLectura />}

      {ventana?.que === "ciudad" && (
        <VentanaCiudad
          ciudad={ventana.ciudad}
          ciudades={ciudades}
          usos={ventana.ciudad ? usos(ventana.ciudad.nombre) : 0}
          onCerrar={() => setVentana(undefined)}
          onGuardar={(nueva, motivo) => {
            const antes = ventana.ciudad
            const estado = (c: CiudadServicio) =>
              c.activa ? "Activa" : "Inactiva"
            const foto = (c: CiudadServicio) =>
              c.fotografo ? "Lo ofrecemos" : "No"
            const error = guardarConfig(
              {
                ciudades: antes
                  ? ciudades.map((c) => (c === antes ? nueva : c))
                  : [...ciudades, nueva],
              },
              antes ? `Modificó la ciudad ${antes.nombre}` : "Creó una ciudad",
              [
                ["Ciudad", nueva.nombre, antes?.nombre ?? ""],
                ["Estado", estado(nueva), antes ? estado(antes) : ""],
                ["Fotógrafo", foto(nueva), antes ? foto(antes) : ""],
              ],
              motivo
            )
            if (!error) setElegida(nueva.nombre)
            return terminar(error, `Guardamos la ciudad ${nueva.nombre}.`)
          }}
        />
      )}
      {ventana?.que === "borrar-ciudad" && ventana.ciudad && (
        <VentanaConfig
          titulo={`Borrar ${ventana.ciudad.nombre}`}
          descripcion="Se borra con todas sus zonas. Si solo quieres que no aparezca, desactívala."
          boton="Borrar ciudad"
          borrar
          onCerrar={() => setVentana(undefined)}
          onGuardar={(motivo) => {
            const { ciudad } = ventana
            const n = usos(ciudad!.nombre)
            if (n)
              return `Tiene ${cuantos(n)}: no se puede borrar. Puedes desactivarla.`
            return terminar(
              guardarConfig(
                { ciudades: ciudades.filter((c) => c !== ciudad) },
                "Borró una ciudad",
                [["Ciudad", "Borrada", ciudad!.nombre]],
                motivo
              ),
              `Borramos ${ciudad!.nombre}.`
            )
          }}
        />
      )}
      {(ventana?.que === "zona" || ventana?.que === "borrar-zona") && (
        <VentanaZona
          key={ventana.que}
          ciudad={actual}
          zona={ventana.zona}
          usos={ventana.zona ? usos(actual.nombre, ventana.zona.nombre) : 0}
          borrando={ventana.que === "borrar-zona"}
          onBorrar={() =>
            setVentana({ que: "borrar-zona", zona: ventana.zona })
          }
          onCerrar={() => setVentana(undefined)}
          onGuardar={(zonas, accion, cambios, motivo) =>
            terminar(
              guardarConfig(
                {
                  ciudades: ciudades.map((c) =>
                    c === actual ? { ...c, zonas } : c
                  ),
                },
                accion,
                cambios,
                motivo
              ),
              `Guardamos las zonas de ${actual.nombre}.`
            )
          }
        />
      )}
    </>
  )
}

function VentanaCiudad({
  ciudad,
  ciudades,
  usos,
  onGuardar,
  onCerrar,
}: {
  ciudad?: CiudadServicio
  ciudades: CiudadServicio[]
  usos: number
  onGuardar: (c: CiudadServicio, motivo: string) => string | undefined
  onCerrar: () => void
}) {
  const [nombre, setNombre] = useState(ciudad?.nombre ?? "")
  const [activa, setActiva] = useState(ciudad?.activa ?? true)
  const [fotografo, setFotografo] = useState(ciudad?.fotografo ?? false)
  return (
    <VentanaConfig
      titulo={ciudad ? `Modificar ${ciudad.nombre}` : "Nueva ciudad"}
      descripcion="Los inmuebles que ya están publicados no cambian."
      boton={ciudad ? "Guardar cambios" : "Crear ciudad"}
      sinMotivo={!ciudad}
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        if (!nombre.trim()) return "Escribe el nombre de la ciudad."
        if (
          ciudades.some(
            (c) => c !== ciudad && llano(c.nombre) === llano(nombre)
          )
        )
          return "Esa ciudad ya está."
        if (usos && nombre.trim() !== ciudad?.nombre)
          return `Tiene ${cuantos(usos)}: no se le puede cambiar el nombre.`
        if (!activa && !ciudades.some((c) => c !== ciudad && c.activa))
          return "Deja al menos una ciudad activa."
        return onGuardar(
          {
            zonas: ciudad?.zonas ?? [],
            nombre: nombre.trim(),
            activa,
            fotografo,
          },
          motivo
        )
      }}
    >
      <Campo
        id="ciudad-nombre"
        label="Nombre"
        autoComplete="off"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
      />
      <Field>
        <Label htmlFor="ciudad-estado">Estado</Label>
        <Select
          id="ciudad-estado"
          value={activa ? "Activa" : "Inactiva"}
          onChange={(e) => setActiva(e.target.value === "Activa")}
        >
          <option>Activa</option>
          <option>Inactiva</option>
        </Select>
      </Field>
      <Casilla
        label="Ofrecemos fotógrafo"
        ayuda="El propietario puede pedir la sesión de fotos gratis."
        checked={fotografo}
        onChange={setFotografo}
      />
    </VentanaConfig>
  )
}

function VentanaZona({
  ciudad,
  zona,
  usos,
  borrando,
  onBorrar,
  onGuardar,
  onCerrar,
}: {
  ciudad: CiudadServicio
  zona?: Zona
  usos: number
  borrando: boolean
  onBorrar: () => void
  onGuardar: (
    zonas: Zona[],
    accion: string,
    cambios: [string, string, string][],
    motivo: string
  ) => string | undefined
  onCerrar: () => void
}) {
  const [nombre, setNombre] = useState(zona?.nombre ?? "")
  const [rural, setRural] = useState(!!zona?.rural)

  if (borrando && zona)
    return (
      <VentanaConfig
        titulo={`Borrar ${zona.nombre}`}
        descripcion={`Deja de aparecer en ${ciudad.nombre}.`}
        boton="Borrar zona"
        borrar
        onCerrar={onCerrar}
        onGuardar={(motivo) =>
          usos
            ? `Tiene ${cuantos(usos)}: no se puede borrar.`
            : onGuardar(
                ciudad.zonas.filter((z) => z !== zona),
                `Borró una zona de ${ciudad.nombre}`,
                [["Zona", "Borrada", zona.nombre]],
                motivo
              )
        }
      />
    )
  return (
    <VentanaConfig
      titulo={zona ? `Modificar ${zona.nombre}` : "Nueva zona"}
      descripcion={`Zona de ${ciudad.nombre}. El tipo define la comisión de las publicaciones nuevas.`}
      boton={zona ? "Guardar cambios" : "Crear zona"}
      sinMotivo={!zona}
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        if (!nombre.trim()) return "Escribe el nombre de la zona."
        if (
          ciudad.zonas.some(
            (z) => z !== zona && llano(z.nombre) === llano(nombre)
          )
        )
          return "Esa zona ya está."
        if (usos && nombre.trim() !== zona?.nombre)
          return `Tiene ${cuantos(usos)}: no se le puede cambiar el nombre.`
        const nueva: Zona = { nombre: nombre.trim(), ...(rural && { rural }) }
        return onGuardar(
          zona
            ? ciudad.zonas.map((z) => (z === zona ? nueva : z))
            : [...ciudad.zonas, nueva],
          zona
            ? `Modificó la zona ${zona.nombre} de ${ciudad.nombre}`
            : `Creó una zona en ${ciudad.nombre}`,
          [
            ["Zona", nueva.nombre, zona?.nombre ?? ""],
            ["Tipo", tipoDe(nueva), zona ? tipoDe(zona) : ""],
          ],
          motivo
        )
      }}
    >
      <Campo
        id="zona-nombre"
        label="Nombre"
        autoComplete="off"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
      />
      <Field>
        <Label htmlFor="zona-tipo">Tipo</Label>
        <Select
          id="zona-tipo"
          value={rural ? "Rural" : "Urbana"}
          onChange={(e) => setRural(e.target.value === "Rural")}
        >
          <option>Urbana</option>
          <option>Rural</option>
        </Select>
      </Field>
      {zona && (
        <Button
          type="button"
          variant="link"
          className="self-start px-0"
          onClick={onBorrar}
        >
          Borrar esta zona
        </Button>
      )}
    </VentanaConfig>
  )
}
