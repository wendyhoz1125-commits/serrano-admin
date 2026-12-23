"use client"

/* Comisiones, gastos de cierre, plazos y documentos: una fila por regla. */
import { useState } from "react"

import { Campo } from "@/components/panel/campo"
import {
  Nota,
  SoloLectura,
  useGuardarConfig,
  VentanaConfig,
  type Pestana,
} from "@/components/panel/configuracion-partes"
import { rutaDe } from "@/components/panel/configuracion-pestanas"
import { Filas } from "@/components/panel/formulario"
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
import {
  PARA,
  pct,
  PLAZOS,
  type ClavePlazo,
  type Documento,
  type Gastos as DatosGastos,
  type Para,
} from "@/lib/configuracion"
import { inmuebles } from "@/lib/inmuebles"
import { proyectos } from "@/lib/proyectos"
import Link from "next/link"

/** «3,33» → 0.0333; `undefined` si no es un porcentaje válido. */
function aFraccion(texto: string, max: number) {
  const n = Number(texto.trim().replace(",", "."))
  return texto.trim() && n > 0 && n <= max
    ? Number((n / 100).toFixed(6))
    : undefined
}
const sinSigno = (n: number) => pct(n).replace(" %", "")

function Tabla({
  label,
  columnas,
  filas,
}: {
  label: string
  columnas: string[]
  filas: { id: string; celdas: React.ReactNode[]; accion?: React.ReactNode }[]
}) {
  return (
    <Table label={label}>
      <TableHeader>
        <TableRow>
          {columnas.map((c) => (
            <TableHead key={c}>{c}</TableHead>
          ))}
          <TableHead>
            <span className="sr-only">Acciones</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filas.map((f) => (
          <TableRow key={f.id}>
            {f.celdas.map((c, n) => (
              <TableCell
                key={n}
                className={
                  n ? "whitespace-normal" : "min-w-44 whitespace-normal"
                }
              >
                {n ? c : <b>{c}</b>}
              </TableCell>
            ))}
            <TableCell>
              <div className="flex justify-end gap-2">{f.accion}</div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

const Modificar = ({ que, onClick }: { que: string; onClick: () => void }) => (
  <Button
    variant="outline"
    size="sm"
    aria-label={`Modificar ${que}`}
    onClick={onClick}
  >
    Modificar
  </Button>
)

/** Ventana para cambiar un solo porcentaje. */
function VentanaPorcentaje({
  nombre,
  descripcion,
  valor,
  onGuardar,
  onCerrar,
}: {
  nombre: string
  descripcion: string
  valor: number
  onGuardar: (nuevo: number, motivo: string) => string | undefined
  onCerrar: () => void
}) {
  const [texto, setTexto] = useState(sinSigno(valor))
  return (
    <VentanaConfig
      titulo={nombre}
      descripcion={descripcion}
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        const nuevo = aFraccion(texto, 30)
        if (!nuevo) return "Escribe un porcentaje entre 0,01 y 30."
        if (nuevo === valor) return "Es el mismo porcentaje que ya tiene."
        return onGuardar(nuevo, motivo)
      }}
    >
      <Campo
        id="porcentaje"
        label="Porcentaje"
        inputMode="decimal"
        autoComplete="off"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
    </VentanaConfig>
  )
}

export function Comisiones({ config, edita, onListo }: Pestana) {
  const c = config.comisiones
  const guardarConfig = useGuardarConfig()
  const [abierta, setAbierta] = useState<string>()
  const filas = [
    ["Propietario", "Zona urbana", "propietario", "urbano"],
    ["Propietario", "Zona rural", "propietario", "rural"],
    ["Constructora", "Zona urbana", "constructora", "urbano"],
    ["Constructora", "Zona rural", "constructora", "rural"],
  ] as const
  const reglas = [
    ...filas.map(([quien, zona, tipo, clase]) => ({
      id: `${tipo}-${clase}`,
      nombre: `${quien}, ${zona.toLowerCase()}`,
      celdas: [quien, zona],
      valor: c[tipo][clase] as number,
      poner: (n: number) => ({ ...c, [tipo]: { ...c[tipo], [clase]: n } }),
    })),
    {
      id: "iva",
      nombre: "IVA de la comisión",
      celdas: ["IVA", "Se suma aparte a todas"],
      valor: c.iva,
      poner: (iva: number) => ({ ...c, iva }),
    },
  ]
  const actual = reglas.find((r) => r.id === abierta)

  return (
    <>
      <Nota>
        Cambiar una comisión no altera los contratos ya firmados: solo aplica a
        las publicaciones nuevas.
      </Nota>
      <Tabla
        label="Comisiones"
        columnas={["Quién vende", "Zona", "Comisión mínima"]}
        filas={reglas.map((r) => ({
          id: r.id,
          celdas: [...r.celdas, pct(r.valor)],
          accion: edita && (
            <Modificar que={r.nombre} onClick={() => setAbierta(r.id)} />
          ),
        }))}
      />
      <Card className="gap-3 p-5">
        <h2 className="text-xl">Cómo se calcula</h2>
        <Filas
          filas={[
            ["Quién la define", "El sistema, según la zona urbana o rural"],
            ["Comisión mayor", "El dueño puede ofrecer más, nunca menos"],
            [
              "Cuándo se cobra",
              "Al firmar escrituras; la descuenta la fiduciaria tras el registro",
            ],
            ["Si no alcanza", "El vendedor paga la diferencia"],
          ]}
        />
      </Card>
      {!edita && <SoloLectura />}
      {actual && (
        <VentanaPorcentaje
          nombre={actual.nombre}
          descripcion="Aplica a las publicaciones nuevas. Las firmadas conservan la suya."
          valor={actual.valor}
          onCerrar={() => setAbierta(undefined)}
          onGuardar={(nuevo, motivo) => {
            const error = guardarConfig(
              { comisiones: actual.poner(nuevo) },
              "Cambió las comisiones",
              [[actual.nombre, pct(nuevo), pct(actual.valor)]],
              motivo
            )
            if (error) return error
            onListo(`${actual.nombre}: ahora es ${pct(nuevo)}.`)
            setAbierta(undefined)
          }}
        />
      )}
    </>
  )
}

const GASTOS: [keyof DatosGastos, string, string][] = [
  ["notaria", "Derechos notariales", "Mitad y mitad: cada parte paga esto"],
  ["impuesto", "Impuesto de registro y beneficencia", "Comprador"],
  ["registro", "Derechos de registro", "Comprador"],
  ["retencion", "Retención en la fuente", "Vendedor"],
]

export function Gastos({ config, edita, onListo }: Pestana) {
  const guardarConfig = useGuardarConfig()
  const [abierto, setAbierto] = useState<(typeof GASTOS)[number]>()
  return (
    <>
      <Nota>
        Se calculan sobre el valor de la escritura. Las ofertas ya aceptadas
        conservan sus valores.
      </Nota>
      <Tabla
        label="Gastos de cierre"
        columnas={["Gasto", "Quién paga", "Porcentaje"]}
        filas={[
          ...GASTOS.map((g) => ({
            id: g[0],
            celdas: [g[1], g[2], pct(config.gastos[g[0]])],
            accion: edita && (
              <Modificar que={g[1]} onClick={() => setAbierto(g)} />
            ),
          })),
          {
            id: "comision",
            celdas: [
              "Comisión de Serrano e IVA",
              "Vendedor",
              "Según el contrato",
            ],
            accion: (
              <Link
                href={rutaDe("comisiones")}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Ver comisiones
              </Link>
            ),
          },
        ]}
      />
      <Nota>
        Son valores de ejemplo: el abogado confirma los porcentajes definitivos.
      </Nota>
      {!edita && <SoloLectura />}
      {abierto && (
        <VentanaPorcentaje
          nombre={abierto[1]}
          descripcion="Aplica a las ofertas que se acepten desde ahora."
          valor={config.gastos[abierto[0]]}
          onCerrar={() => setAbierto(undefined)}
          onGuardar={(nuevo, motivo) => {
            const error = guardarConfig(
              { gastos: { ...config.gastos, [abierto[0]]: nuevo } },
              "Cambió los gastos de cierre",
              [[abierto[1], pct(nuevo), pct(config.gastos[abierto[0]])]],
              motivo
            )
            if (error) return error
            onListo(`${abierto[1]}: ahora es ${pct(nuevo)}.`)
            setAbierto(undefined)
          }}
        />
      )}
    </>
  )
}

export function Plazos({ config, edita, onListo }: Pestana) {
  const guardarConfig = useGuardarConfig()
  const [abierto, setAbierto] = useState<ClavePlazo>()
  const claves = Object.keys(PLAZOS) as ClavePlazo[]
  return (
    <>
      <Nota>
        La plataforma avisa y actúa sola cuando se cumple un plazo. Las ofertas
        ya aceptadas conservan los plazos del cierre. Los días hábiles no
        cuentan sábados, domingos ni festivos.
      </Nota>
      <Tabla
        label="Plazos"
        columnas={["Qué", "Plazo", "Si no se cumple"]}
        filas={claves.map((k) => ({
          id: k,
          celdas: [
            PLAZOS[k].nombre,
            PLAZOS[k].texto(config.plazos[k]),
            PLAZOS[k].falta,
          ],
          accion: edita && (
            <Modificar que={PLAZOS[k].nombre} onClick={() => setAbierto(k)} />
          ),
        }))}
      />
      {!edita && <SoloLectura />}
      {abierto && (
        <VentanaPlazo
          clave={abierto}
          valor={config.plazos[abierto]}
          onCerrar={() => setAbierto(undefined)}
          onGuardar={(nuevo, motivo) => {
            const { nombre, texto } = PLAZOS[abierto]
            const error = guardarConfig(
              { plazos: { ...config.plazos, [abierto]: nuevo } },
              "Cambió los plazos",
              [[nombre, texto(nuevo), texto(config.plazos[abierto])]],
              motivo
            )
            if (error) return error
            onListo(`Guardamos el plazo. ${nombre}: ${texto(nuevo)}.`)
            setAbierto(undefined)
          }}
        />
      )}
    </>
  )
}

/* Estos van de menor a mayor. */
const EN_ORDEN: ClavePlazo[] = ["oferta", "mora"]

function VentanaPlazo({
  clave,
  valor,
  onGuardar,
  onCerrar,
}: {
  clave: ClavePlazo
  valor: number[]
  onGuardar: (nuevo: number[], motivo: string) => string | undefined
  onCerrar: () => void
}) {
  const p = PLAZOS[clave]
  const [textos, setTextos] = useState(valor.map(String))
  return (
    <VentanaConfig
      titulo={p.nombre}
      descripcion={`Si no se cumple: ${p.falta.charAt(0).toLowerCase()}${p.falta.slice(1)}.`}
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        const nuevo = textos.map(Number)
        if (nuevo.some((n) => !Number.isInteger(n) || n < 1 || n > 365))
          return "Escribe números enteros entre 1 y 365."
        if (
          EN_ORDEN.includes(clave) &&
          nuevo.some((n, k) => k && n <= nuevo[k - 1])
        )
          return "Escríbelos de menor a mayor, sin repetir."
        if (String(nuevo) === String(valor))
          return "Es el mismo plazo que ya tiene."
        return onGuardar(nuevo, motivo)
      }}
    >
      <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
        {p.campos.map((label, n) => (
          <Campo
            key={label}
            id={`plazo-${n}`}
            label={label}
            type="number"
            min={1}
            max={365}
            value={textos[n]}
            onChange={(e) =>
              setTextos(textos.map((t, k) => (k === n ? e.target.value : t)))
            }
          />
        ))}
      </div>
    </VentanaConfig>
  )
}

const tipoDoc = (d: Documento) => (d.obligatorio ? "Obligatorio" : "Opcional")

export function Documentos({ config, edita, onListo }: Pestana) {
  const lista = config.documentos
  const guardarConfig = useGuardarConfig()
  const [abierto, setAbierto] = useState<Documento | "nuevo">()
  const [borrar, setBorrar] = useState<Documento>()
  const cerrar = (aviso: string) => {
    onListo(aviso)
    setAbierto(undefined)
    setBorrar(undefined)
  }

  /* Los que ya llegaron conservan su marca con el nombre nuevo. */
  function renombrar(antes: string, ahora: string) {
    const cambia = <T extends { documentos?: string[] }>(x: T) =>
      x.documentos?.includes(antes)
        ? {
            ...x,
            documentos: x.documentos.map((d) => (d === antes ? ahora : d)),
          }
        : x
    inmuebles.guardar(inmuebles.leer().map(cambia))
    proyectos.guardar(proyectos.leer().map(cambia))
  }

  function guardar(nuevo: Documento, motivo: string) {
    const antes = abierto === "nuevo" ? undefined : abierto
    if (!nuevo.nombre) return "Escribe el nombre del documento."
    if (!nuevo.vigencia) return "Escribe la vigencia. Si no vence, dilo."
    if (
      lista.some(
        (d) =>
          d !== antes && d.nombre.toLowerCase() === nuevo.nombre.toLowerCase()
      )
    )
      return "Ese documento ya está."
    const error = guardarConfig(
      {
        documentos: antes
          ? lista.map((d) => (d === antes ? nuevo : d))
          : [...lista, nuevo],
      },
      antes ? `Modificó el documento ${antes.nombre}` : "Agregó un documento",
      [
        ["Nombre", nuevo.nombre, antes?.nombre ?? ""],
        ["Se pide a", nuevo.para, antes?.para ?? ""],
        ["Vigencia", nuevo.vigencia, antes?.vigencia ?? ""],
        ["Tipo", tipoDoc(nuevo), antes ? tipoDoc(antes) : ""],
      ],
      motivo
    )
    if (error) return error
    if (antes && antes.nombre !== nuevo.nombre)
      renombrar(antes.nombre, nuevo.nombre)
    cerrar(`Guardamos el documento ${nuevo.nombre}.`)
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-4xl flex-1 basis-80">
          <Nota>
            Son los documentos que pedimos al publicar. La validación con IA
            revisa los obligatorios; los opcionales no frenan. Solo publica el
            dueño: el certificado debe estar a su nombre.
          </Nota>
        </div>
        {edita && (
          <Button onClick={() => setAbierto("nuevo")}>Nuevo documento</Button>
        )}
      </div>
      <Tabla
        label="Documentos"
        columnas={["Documento", "Se pide a", "Vigencia", "Tipo"]}
        filas={PARA.flatMap((para) =>
          lista
            .filter((d) => d.para === para)
            .map((d) => ({
              id: d.nombre,
              celdas: [
                d.nombre,
                d.para,
                d.vigencia,
                <Badge key="t" variant={d.obligatorio ? "info" : "brand"}>
                  {tipoDoc(d)}
                </Badge>,
              ],
              accion: edita && (
                <>
                  <Modificar que={d.nombre} onClick={() => setAbierto(d)} />
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Borrar ${d.nombre}`}
                    onClick={() => setBorrar(d)}
                  >
                    Borrar
                  </Button>
                </>
              ),
            }))
        )}
      />
      {!edita && <SoloLectura />}
      {abierto && (
        <VentanaDocumento
          doc={abierto === "nuevo" ? undefined : abierto}
          onGuardar={guardar}
          onCerrar={() => setAbierto(undefined)}
        />
      )}
      {borrar && (
        <VentanaConfig
          titulo={`Borrar ${borrar.nombre}`}
          descripcion="Dejamos de pedirlo en las publicaciones nuevas."
          boton="Borrar documento"
          borrar
          onCerrar={() => setBorrar(undefined)}
          onGuardar={(motivo) => {
            const error = guardarConfig(
              { documentos: lista.filter((d) => d !== borrar) },
              "Borró un documento",
              [["Documento", "Borrado", borrar.nombre]],
              motivo
            )
            if (error) return error
            cerrar(`Ya no pedimos ${borrar.nombre}.`)
          }}
        />
      )}
    </>
  )
}

function VentanaDocumento({
  doc,
  onGuardar,
  onCerrar,
}: {
  doc?: Documento
  onGuardar: (d: Documento, motivo: string) => string | undefined
  onCerrar: () => void
}) {
  const [d, setD] = useState<Documento>(
    doc ?? { nombre: "", para: "Inmuebles", vigencia: "", obligatorio: true }
  )
  return (
    <VentanaConfig
      titulo={doc ? "Modificar documento" : "Nuevo documento"}
      descripcion="Así lo ve quien publica."
      boton={doc ? "Guardar cambios" : "Agregar documento"}
      sinMotivo={!doc}
      onCerrar={onCerrar}
      onGuardar={(motivo) =>
        onGuardar(
          { ...d, nombre: d.nombre.trim(), vigencia: d.vigencia.trim() },
          motivo
        )
      }
    >
      <Campo
        id="doc-nombre"
        label="Nombre"
        autoComplete="off"
        value={d.nombre}
        onChange={(e) => setD({ ...d, nombre: e.target.value })}
      />
      <Field>
        <Label htmlFor="doc-para">Se pide a</Label>
        <Select
          id="doc-para"
          value={d.para}
          onChange={(e) => setD({ ...d, para: e.target.value as Para })}
        >
          {PARA.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </Field>
      <Campo
        id="doc-vigencia"
        label="Vigencia"
        placeholder="Ej. Menos de 30 días"
        value={d.vigencia}
        onChange={(e) => setD({ ...d, vigencia: e.target.value })}
      />
      <Field>
        <Label htmlFor="doc-tipo">Tipo</Label>
        <Select
          id="doc-tipo"
          value={tipoDoc(d)}
          onChange={(e) =>
            setD({ ...d, obligatorio: e.target.value === "Obligatorio" })
          }
        >
          <option>Obligatorio</option>
          <option>Opcional</option>
        </Select>
      </Field>
    </VentanaConfig>
  )
}
