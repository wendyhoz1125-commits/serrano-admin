"use client"

/* A qué portales se envían los inmuebles. La conexión real la hace el servidor. */
import { Globe } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Campo, Casilla } from "@/components/panel/campo"
import {
  Alternar,
  FormularioConfig,
  Nota,
  SoloLectura,
  useGuardarConfig,
  VentanaConfig,
  type Cambio,
  type Pestana,
} from "@/components/panel/configuracion-partes"
import { EmptyState } from "@/components/panel/empty-state"
import { Filas } from "@/components/panel/inmueble-cliente"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Input, Label, Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { claveZona, type Portal } from "@/lib/configuracion"
import { inmuebles, type Inmueble } from "@/lib/inmuebles"
import { anunciosDe, conectado, estadoPortal, sinEnviar } from "@/lib/portales"
import { useSesion } from "@/lib/session"

const TONO = {
  Conectado: "success",
  Incompleto: "info",
  Apagado: "secondary",
} as const
const VISTAS = [
  ["conexiones", "Conexiones"],
  ["anuncios", "Anuncios"],
  ["barrios", "Barrios"],
] as const
type Vista = (typeof VISTAS)[number][0]

export function Portales(p: Pestana) {
  const { puede } = useSesion()
  const [vista, setVista] = useState<Vista>("conexiones")
  const configura = puede("conectar-y-configurar-portales")
  const relaciona = puede("relacionar-barrios-con-los-portales")
  const ir = (v: Vista) => {
    setVista(v)
    p.onListo("")
  }
  return (
    <>
      <Alternar
        label="Vista de portales"
        opciones={VISTAS}
        valor={vista}
        onChange={ir}
      />
      {vista === "conexiones" && <Conexiones {...p} edita={configura} />}
      {vista === "anuncios" && <Anuncios {...p} onIr={ir} />}
      {vista === "barrios" && <Barrios {...p} edita={relaciona} />}
    </>
  )
}

function Conexiones({ config, edita, onListo }: Pestana) {
  const lista = inmuebles.useValor()
  const [abierto, setAbierto] = useState<Portal>()
  const activos = config.portales.filter(conectado)
  const total = activos.reduce(
    (s, p) => s + anunciosDe(p, config.barrios, lista).salen.length,
    0
  )
  const cifras = [
    ["Portales conectados", `${activos.length} de ${config.portales.length}`],
    ["Anuncios publicados", `${total}`],
    ["Inmuebles sin ningún portal", `${sinEnviar(lista).length}`],
  ]
  return (
    <>
      {activos.length === 0 && (
        <EmptyState icon={Globe} title="Todavía no hay portales conectados">
          Conecta un portal para que tus inmuebles disponibles se publiquen allí
          sin cargarlos uno por uno.
        </EmptyState>
      )}
      <dl className="grid gap-4 sm:grid-cols-3">
        {cifras.map(([dato, valor]) => (
          <Card key={dato} className="gap-1 p-5">
            <dt className="text-sm text-muted-foreground">{dato}</dt>
            <dd className="text-[28px] leading-tight font-semibold">{valor}</dd>
          </Card>
        ))}
      </dl>
      <Table label="Portales">
        <TableHeader>
          <TableRow>
            <TableHead>Portal</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Conexión</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Anuncios</TableHead>
            <TableHead>Actualizado</TableHead>
            {edita && (
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {config.portales.map((p) => {
            const { salen, sinBarrio } = anunciosDe(p, config.barrios, lista)
            const detalle = [
              p.plan && `Plan: ${salen.length} de ${p.plan}`,
              sinBarrio.length && `${sinBarrio.length} sin barrio`,
              p.marcados && "Solo los marcados",
            ].filter(Boolean)
            const estado = estadoPortal(p)
            return (
              <TableRow key={p.id}>
                <TableCell>
                  <b>{p.nombre}</b>
                </TableCell>
                <TableCell>{p.pago ? "Pago" : "Gratis"}</TableCell>
                <TableCell>{p.conexion}</TableCell>
                <TableCell>
                  <Badge variant={TONO[estado]}>{estado}</Badge>
                </TableCell>
                <TableCell>
                  {conectado(p) ? salen.length : "—"}
                  {conectado(p) && detalle.length > 0 && (
                    <span className="block text-sm text-muted-foreground">
                      {detalle.join(" · ")}
                    </span>
                  )}
                </TableCell>
                <TableCell>{p.actualizado}</TableCell>
                {edita && (
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Configurar ${p.nombre}`}
                      onClick={() => setAbierto(p)}
                    >
                      {estado === "Incompleto" ? "Conectar" : "Configurar"}
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      {!edita && <SoloLectura />}
      {abierto && (
        <VentanaPortal
          portal={abierto}
          portales={config.portales}
          publicados={lista.filter((i) => i.sitio === "Publicado")}
          enArchivo={anunciosDe(abierto, config.barrios, lista).salen.length}
          onCerrar={() => setAbierto(undefined)}
          onListo={(aviso) => {
            onListo(aviso)
            setAbierto(undefined)
          }}
        />
      )}
    </>
  )
}

const TODOS = "Todos los disponibles"
const MARCADOS = "Solo los que yo marque"

function VentanaPortal({
  portal,
  portales,
  publicados,
  enArchivo,
  onListo,
  onCerrar,
}: {
  portal: Portal
  portales: Portal[]
  publicados: Inmueble[]
  enArchivo: number
  onListo: (aviso: string) => void
  onCerrar: () => void
}) {
  const guardarConfig = useGuardarConfig()
  const conClave = portal.conexion === "Clave"
  const [d, setD] = useState(portal)
  const [plan, setPlan] = useState(String(portal.plan ?? ""))
  const [clave, setClave] = useState("")
  const [errorClave, setErrorClave] = useState<string>()
  const [prueba, setPrueba] = useState("")
  const direccion = `https://serrano-inmobiliaria.com/feeds/${portal.id}.xml`

  /* Modo de prueba: el portal real responde desde el servidor. */
  function revisarClave() {
    const mala = clave
      ? clave.length < 8 || /^(.)\1*$/.test(clave)
      : !portal.clave
    setErrorClave(
      mala
        ? clave
          ? "El portal no aceptó esta clave. Usa la clave de integración, no la contraseña de tu cuenta."
          : "Escribe la clave de integración."
        : undefined
    )
    return !mala
  }

  function guardar(motivo: string) {
    const n = plan.trim() ? Number(plan) : undefined
    if (n !== undefined && (!Number.isInteger(n) || n < 1))
      return "Escribe cuántos anuncios permite tu plan."
    if (d.marcados && !d.marcados.length) return "Marca al menos un inmueble."
    if (conClave && d.encendido) {
      if (!d.codigo?.trim()) return "Escribe el código de la inmobiliaria."
      if (!revisarClave()) return "Revisa la clave de integración."
    }
    const nuevo: Portal = {
      ...d,
      plan: n,
      clave: portal.clave || !!clave || undefined,
      actualizado: portal.clave || !clave ? portal.actualizado : "Ahora",
    }
    const encendido = (p: Portal) => (p.encendido ? "Encendido" : "Apagado")
    const envia = (p: Portal) =>
      p.marcados ? `Marcados: ${p.marcados.join(", ")}` : TODOS
    const cambios: Cambio[] = [
      ["Estado", encendido(nuevo), encendido(portal)],
      ["Código", nuevo.codigo || "Sin dato", portal.codigo || "Sin dato"],
      [
        "Anuncios del plan",
        String(nuevo.plan ?? "Sin límite"),
        String(portal.plan ?? "Sin límite"),
      ],
      ["Qué se envía", envia(nuevo), envia(portal)],
      [
        "Enviar primero",
        nuevo.prioridad ?? "Los más recientes",
        portal.prioridad ?? "Los más recientes",
      ],
      ["Clave de integración", clave ? "Clave nueva" : "", ""],
    ]
    const error = guardarConfig(
      { portales: portales.map((p) => (p.id === portal.id ? nuevo : p)) },
      `Configuró ${portal.nombre}`,
      cambios,
      motivo
    )
    if (error) return error
    onListo(`Guardamos ${portal.nombre}.`)
  }

  return (
    <VentanaConfig
      titulo={portal.nombre}
      descripcion={`Portal ${portal.pago ? "de pago" : "gratuito"}. ${conClave ? "Se conecta con la clave de integración." : "Lee un archivo XML que genera la plataforma."}`}
      onCerrar={onCerrar}
      onGuardar={guardar}
    >
      <Field>
        <Label htmlFor="portal-estado">Estado</Label>
        <Select
          id="portal-estado"
          value={d.encendido ? "Encendido" : "Apagado"}
          onChange={(e) =>
            setD({ ...d, encendido: e.target.value === "Encendido" })
          }
        >
          <option>Encendido</option>
          <option>Apagado</option>
        </Select>
      </Field>
      {conClave ? (
        <>
          <Campo
            id="portal-codigo"
            label="Código de la inmobiliaria en el portal"
            autoComplete="off"
            value={d.codigo ?? ""}
            onChange={(e) => setD({ ...d, codigo: e.target.value })}
          />
          <Campo
            id="portal-clave"
            label={
              portal.clave
                ? "Nueva clave de integración (opcional)"
                : "Clave de integración"
            }
            type="password"
            autoComplete="off"
            ayuda="Se guarda cifrada y no se vuelve a mostrar."
            error={errorClave}
            value={clave}
            onChange={(e) => {
              setClave(e.target.value)
              setErrorClave(undefined)
              setPrueba("")
            }}
          />
          <Campo
            id="portal-plan"
            label="Anuncios de tu plan (opcional)"
            type="number"
            min={1}
            ayuda="Si lo dejas vacío, no hay límite."
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
          />
        </>
      ) : (
        <>
          <Field>
            <Label htmlFor="portal-xml">Dirección del archivo</Label>
            <div className="flex gap-2">
              <Input id="portal-xml" readOnly value={direccion} />
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  navigator.clipboard.writeText(direccion).then(
                    () => setPrueba("Copiamos la dirección."),
                    () => setPrueba("No se pudo copiar: selecciónala a mano.")
                  )
                }
              >
                Copiar
              </Button>
            </div>
            <span className="text-sm text-muted-foreground">
              Pégala una sola vez en el portal. Él la vuelve a leer cada cierto
              tiempo.
            </span>
          </Field>
          <Filas
            filas={[
              ["Última lectura del portal", portal.actualizado],
              ["Inmuebles en el archivo", String(enArchivo)],
            ]}
          />
        </>
      )}
      <Field>
        <Label htmlFor="portal-envia">Qué inmuebles se envían</Label>
        <Select
          id="portal-envia"
          value={d.marcados ? MARCADOS : TODOS}
          onChange={(e) =>
            setD({
              ...d,
              marcados:
                e.target.value === MARCADOS
                  ? (portal.marcados ?? [])
                  : undefined,
            })
          }
        >
          <option>{TODOS}</option>
          <option>{MARCADOS}</option>
        </Select>
      </Field>
      {d.marcados && (
        <div
          role="group"
          aria-label="Inmuebles marcados"
          className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-lg border border-border p-3"
        >
          {publicados.map((i) => (
            <Casilla
              key={i.id}
              label={`${i.id} · ${i.titulo}`}
              checked={d.marcados!.includes(i.id)}
              onChange={(si) =>
                setD({
                  ...d,
                  marcados: si
                    ? [...d.marcados!, i.id]
                    : d.marcados!.filter((x) => x !== i.id),
                })
              }
            />
          ))}
        </div>
      )}
      {plan.trim() && (
        <Field>
          <Label htmlFor="portal-prioridad">
            Si no alcanza el plan, enviar primero
          </Label>
          <Select
            id="portal-prioridad"
            value={d.prioridad ?? "Los más recientes"}
            onChange={(e) =>
              setD({
                ...d,
                prioridad: e.target.value as Portal["prioridad"],
              })
            }
          >
            <option>Los más recientes</option>
            <option>Los de mayor precio</option>
          </Select>
        </Field>
      )}
      {conClave && (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() =>
            setPrueba(
              revisarClave() ? "Conexión correcta. (Modo de prueba.)" : ""
            )
          }
        >
          Probar conexión
        </Button>
      )}
      {prueba && <Alert variant="success">{prueba}</Alert>}
    </VentanaConfig>
  )
}

function Anuncios({ config, onIr }: Pestana & { onIr: (v: Vista) => void }) {
  const lista = inmuebles.useValor()
  const activos = config.portales
    .filter(conectado)
    .map((p) => ({ p, ...anunciosDe(p, config.barrios, lista) }))
    .sort((a, b) => b.salen.length - a.salen.length)
  const mayor = Math.max(1, ...activos.map((a) => a.salen.length))
  const faltas = [
    ...sinEnviar(lista).map(({ inmueble, falta }) => ({
      id: inmueble.id,
      motivo: falta,
      quienes: [inmueble],
      donde: "Ningún portal",
      accion: (
        <Link
          href={`/inmuebles/ficha?id=${inmueble.id}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Completar datos
        </Link>
      ),
    })),
    ...activos.flatMap(({ p, sinBarrio, sinCupo }) => [
      {
        id: `${p.id}-barrio`,
        motivo: "Barrio sin relacionar",
        quienes: sinBarrio,
        donde: p.nombre,
        accion: (
          <Button variant="outline" size="sm" onClick={() => onIr("barrios")}>
            Relacionar barrios
          </Button>
        ),
      },
      {
        id: `${p.id}-cupo`,
        motivo: "Sin cupo en el plan",
        quienes: sinCupo,
        donde: p.nombre,
        accion: (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onIr("conexiones")}
          >
            Ver el plan
          </Button>
        ),
      },
    ]),
  ].filter((f) => f.quienes.length)

  return (
    <>
      <Card className="gap-4 p-5">
        <h2 className="text-[22px]">Anuncios por portal</h2>
        {activos.length === 0 && <p>Todavía no hay portales conectados.</p>}
        <ul className="flex flex-col gap-2.5">
          {activos.map(({ p, salen }) => (
            <li
              key={p.id}
              className="grid grid-cols-[8rem_minmax(0,1fr)_2rem] items-center gap-3"
            >
              <span>{p.nombre}</span>
              <span aria-hidden className="h-3 rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-primary"
                  style={{ width: `${(salen.length / mayor) * 100}%` }}
                />
              </span>
              <b className="text-right">{salen.length}</b>
            </li>
          ))}
        </ul>
      </Card>
      <h2 className="text-[22px]">Inmuebles que no se están enviando</h2>
      {faltas.length === 0 ? (
        <Nota>Todos los inmuebles disponibles están saliendo.</Nota>
      ) : (
        <Table label="Inmuebles que no se están enviando">
          <TableHeader>
            <TableRow>
              <TableHead>Motivo</TableHead>
              <TableHead>Inmuebles</TableHead>
              <TableHead>No salen en</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {faltas.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="whitespace-normal">
                  <b>{f.motivo}</b>
                </TableCell>
                <TableCell>
                  {f.quienes.map((i) => (
                    <span key={i.id} className="block">
                      {i.id} · {i.titulo}
                    </span>
                  ))}
                </TableCell>
                <TableCell>{f.donde}</TableCell>
                <TableCell className="text-right">{f.accion}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  )
}

function Barrios(p: Pestana) {
  const conBarrios = p.config.portales.filter((x) => x.conexion === "Clave")
  const [id, setId] = useState("mercado-libre")
  const portal = conBarrios.find((x) => x.id === id) ?? conBarrios[0]
  return (
    <>
      <Field className="max-w-xs">
        <Label htmlFor="barrios-portal">Portal</Label>
        <Select
          id="barrios-portal"
          value={portal.id}
          onChange={(e) => setId(e.target.value)}
        >
          {conBarrios.map((x) => (
            <option key={x.id} value={x.id}>
              {x.nombre}
            </option>
          ))}
        </Select>
      </Field>
      <Relaciones
        key={portal.id + JSON.stringify(p.config.barrios[portal.id])}
        {...p}
        portal={portal}
      />
    </>
  )
}

const ELIGE = "Elige un barrio"

function Relaciones({
  config,
  edita,
  onListo,
  portal,
}: Pestana & { portal: Portal }) {
  const lista = inmuebles.useValor()
  const guardarConfig = useGuardarConfig()
  const antes = config.barrios[portal.id] ?? {}
  const [d, setD] = useState(antes)
  const [texto, setTexto] = useState("")
  const [solo, setSolo] = useState(false)

  const filas = config.ciudades
    .filter((c) => c.activa)
    .flatMap((c) =>
      c.zonas.map((z) => ({
        clave: claveZona(c.nombre, z.nombre),
        zona: z.nombre,
        ciudad: c.nombre,
        inmuebles: lista.filter(
          (i) =>
            i.sitio === "Publicado" &&
            i.ciudad === c.nombre &&
            i.zona === z.nombre
        ).length,
      }))
    )
    .sort((a, b) => b.inmuebles - a.inmuebles)
  const sinSalir = filas.reduce(
    (s, f) => s + (antes[f.clave] ? 0 : f.inmuebles),
    0
  )
  const visibles = filas.filter(
    (f) =>
      `${f.zona} ${f.ciudad}`
        .toLowerCase()
        .includes(texto.trim().toLowerCase()) &&
      /* Lo que se acaba de relacionar sigue a la vista hasta guardar. */
      (!solo || !antes[f.clave])
  )
  /* Ejemplo de la lista del portal; la real llega con la conexión. */
  const opciones = (zona: string, actual?: string) => [
    ...new Set([
      ELIGE,
      zona,
      `${zona} II`,
      "Centro",
      ...(actual ? [actual] : []),
    ]),
  ]

  function guardar(motivo: string) {
    const error = guardarConfig(
      { barrios: { ...config.barrios, [portal.id]: d } },
      `Relacionó barrios con ${portal.nombre}`,
      filas.map((f) => [
        `${f.zona}, ${f.ciudad}`,
        d[f.clave] ?? "Sin relacionar",
        antes[f.clave] ?? "Sin relacionar",
      ]),
      motivo
    )
    if (!error) onListo(`Guardamos los barrios de ${portal.nombre}.`)
    return error
  }

  return (
    <FormularioConfig
      edita={edita}
      cambiado={JSON.stringify(d) !== JSON.stringify(antes)}
      onGuardar={guardar}
      onDescartar={() => setD(antes)}
    >
      <Nota>
        Cada portal tiene su propia lista de barrios.
        {sinSalir > 0 &&
          ` ${sinSalir === 1 ? "1 inmueble no sale" : `${sinSalir} inmuebles no salen`} en ${portal.nombre} porque su barrio no está relacionado.`}
      </Nota>
      <div className="flex flex-wrap items-center gap-4">
        <Input
          type="search"
          aria-label="Buscar barrio"
          placeholder="Buscar barrio"
          className="sm:w-72"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <Casilla
          label="Solo sin relacionar"
          checked={solo}
          onChange={setSolo}
        />
      </div>
      {visibles.length === 0 ? (
        <p>
          {solo && !texto
            ? "Todos los barrios están relacionados."
            : "No hay barrios con esa búsqueda."}
        </p>
      ) : (
        <Table label={`Barrios en ${portal.nombre}`}>
          <TableHeader>
            <TableRow>
              <TableHead>Barrio en Serrano</TableHead>
              <TableHead>Ciudad</TableHead>
              <TableHead>Inmuebles</TableHead>
              <TableHead>Barrio en {portal.nombre}</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibles.map((f) => (
              <TableRow key={f.clave}>
                <TableCell>
                  <b>{f.zona}</b>
                </TableCell>
                <TableCell>{f.ciudad}</TableCell>
                <TableCell>{f.inmuebles}</TableCell>
                <TableCell>
                  <Select
                    aria-label={`${f.zona}, ${f.ciudad}, en ${portal.nombre}`}
                    className="w-56"
                    disabled={!edita}
                    value={d[f.clave] ?? ELIGE}
                    onChange={(e) => {
                      const resto = { ...d }
                      delete resto[f.clave]
                      setD(
                        e.target.value === ELIGE
                          ? resto
                          : { ...d, [f.clave]: e.target.value }
                      )
                      onListo("")
                    }}
                  >
                    {opciones(f.zona, d[f.clave]).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </Select>
                </TableCell>
                <TableCell>
                  <Badge variant={d[f.clave] ? "success" : "info"}>
                    {d[f.clave] ? "Relacionado" : "Pendiente"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </FormularioConfig>
  )
}
