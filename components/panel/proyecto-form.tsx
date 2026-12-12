"use client"

/* Crear y editar proyecto: los mismos pasos y datos que pide el portal de clientes. */
import { Plus, Trash2 } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { CampoMotivo } from "@/components/panel/campo-motivo"
import {
  Asistente,
  Bloque,
  Calculado,
  Casillas,
  Contador,
  Dinero,
  Documentos,
  Lista,
  Nota,
  Parrafo,
  rejilla,
  Resumen,
  Segmentado,
  SubirFotos,
  Texto,
  TIPOS_DOCUMENTO,
  VistaPrevia,
} from "@/components/panel/asistente"
import { Casilla } from "@/components/panel/campo"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, Label } from "@/components/ui/input"
import { dejarAviso } from "@/lib/aviso"
import { asesoresDe, pesos } from "@/lib/inmuebles"
import { cambiosDeFicha } from "@/lib/historial-fichas"
import {
  AMENIDADES,
  cuentaGrupo,
  DOCS_CONSTRUCTORA,
  DOCS_PROYECTO,
  ETAPAS_PROYECTO,
  guardarProyecto,
  listaAptos,
  permisosProyectos,
  PODER_PROYECTO,
  proyectos,
  type Grupo,
  type Proyecto,
  type Tipologia,
} from "@/lib/proyectos"
import { CIUDADES } from "@/lib/sedes"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

const PASOS = [
  "Proyecto",
  "Tipologías y precios",
  "Contacto y representante",
  "Documentos y fotos",
  "Revisión",
]
const ENTREGAS = [
  "Entrega dic. 2026",
  "Entrega jun. 2027",
  "Entrega dic. 2027",
  "Entrega jun. 2028",
  "Entrega dic. 2028",
]
const LISTO = "Listo para habitar"
const SI_NO = ["Sí", "No"] as const

const numeros = (desde: number, hasta: number) =>
  Array.from({ length: Math.max(0, hasta - desde + 1) }, (_, n) =>
    String(desde + n)
  )
const digitos = (s: string) => s.replace(/\D/g, "")

const grupo = (pisos: number): Grupo => ({
  torre: 0,
  desde: 1,
  hasta: pisos,
  aptos: "",
  precio: 0,
})

const tipologia = (n: number, pisos: number): Tipologia => ({
  nombre: `Tipo ${String.fromCharCode(65 + n)}`,
  area: 0,
  areaConstruida: 0,
  alcobas: 2,
  banos: 2,
  parqueaderos: 1,
  balcon: "Sin balcón",
  deposito: "No",
  servicio: "No",
  administracion: 0,
  plano: "",
  grupos: [grupo(pisos)],
  precio: 0,
  unidades: 0,
  disponibles: 0,
})

function valores(p?: Proyecto) {
  return {
    etapa: p?.etapa ?? ETAPAS_PROYECTO[0],
    nombre: p?.nombre ?? "",
    constructora: p?.constructora ?? "",
    ciudad: p?.ciudad ?? CIUDADES[0],
    comuna: p?.comuna ?? "",
    barrio: p?.barrio ?? "",
    direccion: p?.direccion ?? "",
    estrato: String(p?.estrato ?? 4),
    entrega: p?.entrega ?? ENTREGAS[2],
    torres: p?.torres ?? 1,
    pisos: p?.pisos ?? 10,
    descripcion: p?.descripcion ?? "",
    zonas: p?.zonas ?? [],
    tipologias: p?.tipologias ?? [tipologia(0, 10)],
    separacion: p?.separacion ?? 0,
    cuotaInicial: p?.cuotaInicial ?? "30 % del valor",
    cuotasObra: p?.cuotasObra ?? "24 cuotas mensuales",
    fiduciaria: p?.fiduciaria ?? "",
    credito: p?.credito ?? true,
    leasing: p?.leasing ?? true,
    subsidios: p?.subsidios ?? false,
    ahorro: p?.ahorro ?? false,
    nombreC: p?.contacto.nombre ?? "",
    apellidoC: p?.contacto.apellido ?? "",
    correoC: p?.contacto.correo ?? "",
    telefonoC: p?.contacto.telefono ?? "",
    propio: (p?.representante ? "No" : "Sí") as "Sí" | "No",
    nombreR: p?.representante?.nombre ?? "",
    apellidoR: p?.representante?.apellido ?? "",
    tipoDoc: p?.representante?.tipoDoc ?? TIPOS_DOCUMENTO[0],
    documento: p?.representante?.documento ?? "",
    telefonoR: p?.representante?.telefono ?? "",
    correoR: p?.representante?.correo ?? "",
    observaciones: p?.observaciones ?? "",
    documentos: p?.documentos ?? [],
    fotos: p?.fotos ?? (p?.foto ? [p.foto] : []),
    asesor: p?.asesor ?? "",
  }
}
type Datos = ReturnType<typeof valores>

export function ProyectoNuevo() {
  const { usuario: yo, puede } = useSesion()
  if (!permisosProyectos(yo, puede).crear)
    return <SinPermiso seccion="Nuevo proyecto" />
  return <Formulario />
}

export function ProyectoModificar() {
  const { usuario: yo, puede } = useSesion()
  const id = useSearchParams().get("id")
  const p = proyectos.useValor().find((x) => x.id === id)
  if (!p || !permisosProyectos(yo, puede).modificar(p))
    return <SinPermiso seccion="Editar proyecto" />
  return <Formulario key={p.id} proyecto={p} />
}

function Formulario({ proyecto }: { proyecto?: Proyecto }) {
  const router = useRouter()
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosProyectos(yo, puede)
  const lista = proyectos.useValor()
  const asesores = asesoresDe(usuarios.useValor())
  const [d, setD] = useState<Datos>(() => valores(proyecto))
  const [sel, setSel] = useState(0)
  const [declaro, setDeclaro] = useState(false)
  const [paso, setPaso] = useState(0)
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState("")
  const [verLista, setVerLista] = useState(false)

  const poner =
    <K extends keyof Datos>(k: K) =>
    (v: Datos[K]) =>
      setD((x) => ({ ...x, [k]: v }))

  const propio = d.propio === "Sí"
  const inmediata = d.etapa === "Entrega inmediata"
  const tip = d.tipologias[Math.min(sel, d.tipologias.length - 1)]
  const cuantos = (t: Tipologia) =>
    t.grupos.reduce((s, g) => s + cuentaGrupo(g, d.torres), 0)
  const total = d.tipologias.reduce((s, t) => s + cuantos(t), 0)
  const yoAsesoro = asesores.find((u) => u.id === yo?.id)?.id
  const asignado = proyecto
    ? proyecto.asesor
    : !permisos.asignar
      ? (yo?.id ?? "")
      : d.asesor || yoAsesoro || asesores[0]?.id || ""

  const cambiar = (patch: Partial<Tipologia>) =>
    poner("tipologias")(
      d.tipologias.map((t) => (t === tip ? { ...t, ...patch } : t))
    )
  const cambiarGrupo = (n: number, patch: Partial<Grupo>) =>
    cambiar({
      grupos: tip.grupos.map((g, m) => (m === n ? { ...g, ...patch } : g)),
    })

  const conPrecio = d.tipologias
    .flatMap((t) => t.grupos.map((g) => g.precio))
    .filter(Boolean)
  const desde = conPrecio.length ? Math.min(...conPrecio) : 0

  function inmueblesDelProyecto() {
    return d.tipologias.flatMap((t, n) =>
      t.grupos.flatMap((g, m) =>
        numeros(1, d.torres)
          .map(Number)
          .filter((torre) => !g.torre || g.torre === torre)
          .flatMap((torre) =>
            numeros(g.desde, Math.min(g.hasta, d.pisos)).flatMap((piso) =>
              listaAptos(g.aptos).map((a) => ({
                clave: `${n}-${m}-${torre}-${piso}${a}`,
                torre,
                piso,
                apto: `${piso}${a}`,
                tipologia: t.nombre,
                precio: g.precio,
              }))
            )
          )
      )
    )
  }

  /* Cada apartamento debe quedar en una sola tipología. */
  function repetido() {
    const visto = new Set<string>()
    for (const t of d.tipologias)
      for (const g of t.grupos)
        for (let torre = 1; torre <= d.torres; torre++) {
          if (g.torre && g.torre !== torre) continue
          for (let piso = g.desde; piso <= g.hasta; piso++)
            for (const a of listaAptos(g.aptos)) {
              const clave = `${torre}-${piso}${a}`
              if (visto.has(clave))
                return `La torre ${torre} tiene el apartamento ${piso}${a} dos veces.`
              visto.add(clave)
            }
        }
    return ""
  }

  function validar(): string {
    if (paso === 0) {
      if (d.nombre.trim().length < 3) return "Escribe el nombre del proyecto."
      if (d.constructora.trim().length < 2)
        return "Escribe el nombre de la constructora."
      if (d.barrio.trim().length < 2) return "Escribe el barrio."
      if (d.direccion.trim().length < 5)
        return "Escribe la dirección del proyecto."
      if (!proyecto && d.descripcion.trim().length < 120)
        return `La descripción necesita mínimo 120 caracteres. Llevas ${d.descripcion.trim().length}.`
    }
    if (paso === 1) {
      const mala = d.tipologias.findIndex(
        (t) =>
          !t.nombre.trim() ||
          !(t.area > 0) ||
          !t.grupos.every(
            (g) =>
              g.desde >= 1 &&
              g.hasta >= g.desde &&
              g.hasta <= d.pisos &&
              g.torre <= d.torres &&
              g.precio > 0 &&
              listaAptos(g.aptos).length > 0
          )
      )
      if (mala >= 0) {
        setSel(mala)
        return `Completa ${d.tipologias[mala].nombre || "la tipología"}: nombre, área privada y, en cada grupo, pisos dentro de 1 a ${d.pisos}, apartamentos y precio.`
      }
      return repetido()
    }
    if (paso === 2) {
      if (d.nombreC.trim().length < 2) return "Escribe el nombre de contacto."
      if (d.apellidoC.trim().length < 2)
        return "Escribe el apellido de contacto."
      if (digitos(d.telefonoC).length < 7) return "Escribe el teléfono."
      if (!propio) {
        if (d.nombreR.trim().length < 2)
          return "Escribe el nombre del representante legal."
        if (d.apellidoR.trim().length < 2)
          return "Escribe el apellido del representante legal."
        if (digitos(d.documento).length < 5)
          return "Escribe el número de documento del representante legal."
        if (digitos(d.telefonoR).length < 7)
          return "Escribe el teléfono del representante legal."
      }
    }
    if (paso === 3 && !propio && !d.documentos.includes(PODER_PROYECTO))
      return "Sube el poder firmado por el representante legal."
    if (paso === 4 && !declaro) return "Marca la confirmación para continuar."
    return ""
  }

  function guardar() {
    const siguiente =
      Math.max(0, ...lista.map((x) => Number(x.id.slice(3)) || 0)) + 1
    const id = proyecto?.id ?? `PR-${String(siguiente).padStart(2, "0")}`
    const ficha: Proyecto = {
      id,
      punto: proyecto?.punto ?? { x: 50, y: 50 },
      visitas: proyecto?.visitas ?? 0,
      orden: proyecto?.orden ?? Math.max(0, ...lista.map((x) => x.orden)) + 1,
      asesor: asignado,
      etapa: d.etapa,
      nombre: d.nombre.trim(),
      constructora: d.constructora.trim(),
      ciudad: d.ciudad,
      comuna: d.comuna.trim() || undefined,
      barrio: d.barrio.trim(),
      direccion: d.direccion.trim(),
      estrato: Number(d.estrato),
      entrega: inmediata
        ? LISTO
        : d.entrega === LISTO
          ? ENTREGAS[2]
          : d.entrega,
      torres: d.torres,
      pisos: d.pisos,
      descripcion: d.descripcion.trim(),
      zonas: d.zonas,
      tipologias: d.tipologias.map((t, n) => {
        const antes = proyecto?.tipologias[n]
        const vendidas = antes ? antes.unidades - antes.disponibles : 0
        const unidades = cuantos(t)
        return {
          ...t,
          nombre: t.nombre.trim(),
          precio: Math.min(...t.grupos.map((g) => g.precio)),
          unidades,
          disponibles: Math.max(0, unidades - vendidas),
        }
      }),
      separacion: d.separacion,
      cuotaInicial: d.cuotaInicial,
      cuotasObra: d.cuotasObra,
      fiduciaria: d.fiduciaria.trim(),
      credito: d.credito,
      leasing: d.leasing,
      subsidios: d.subsidios,
      ahorro: d.ahorro,
      contacto: {
        nombre: d.nombreC.trim(),
        apellido: d.apellidoC.trim(),
        correo: d.correoC.trim(),
        telefono: d.telefonoC,
      },
      representante: propio
        ? undefined
        : {
            nombre: d.nombreR.trim(),
            apellido: d.apellidoR.trim(),
            tipoDoc: d.tipoDoc,
            documento: d.documento,
            telefono: d.telefonoR,
            correo: d.correoR.trim(),
          },
      observaciones: d.observaciones.trim() || undefined,
      documentos: d.documentos,
      fotos: d.fotos,
      foto: d.fotos[0],
    }
    if (proyecto && !motivo.trim() && cambiosDeFicha(proyecto, ficha).length)
      return setError("Escribe por qué haces el cambio.")
    const guardado = guardarProyecto(ficha, motivo)
    if (!guardado)
      return setError(
        "No pudimos guardar: el navegador no tiene espacio. Quita alguna foto."
      )
    dejarAviso(
      proyecto ? "Guardamos los cambios." : `Creamos el proyecto ${id}.`
    )
    router.push("/proyectos")
  }

  function ir(p: number) {
    setError("")
    setPaso(p)
  }

  const subir = (nombre: string) =>
    poner("documentos")([...new Set([...d.documentos, nombre])])

  return (
    <Asistente
      titulo={proyecto ? "Editar proyecto" : "Nuevo proyecto"}
      volver="/proyectos"
      pasos={PASOS}
      paso={paso}
      error={error}
      accion={proyecto ? "Guardar cambios" : "Crear proyecto"}
      editando={
        !!proyecto &&
        (() => {
          const e = validar()
          setError(e)
          if (!e) guardar()
        })
      }
      lateral={
        <>
          {proyecto && (
            <CampoMotivo
              id="motivo-ficha"
              value={motivo}
              onChange={(v) => {
                setMotivo(v)
                setError("")
              }}
            />
          )}
          <Nota titulo="Serrano revisa antes de publicar">
            {proyecto
              ? "Los cambios se guardan en el panel."
              : "El proyecto queda creado en el panel; no se publica solo."}
          </Nota>
          <VistaPrevia
            titulo={d.nombre || "Proyecto sin nombre"}
            detalle={`${d.ciudad} · ${total} inmuebles`}
            foto={d.fotos[0]}
            insignia={d.etapa}
          />
        </>
      }
      onPaso={ir}
      onContinuar={() => {
        const e = validar()
        setError(e)
        if (e) return
        if (paso < PASOS.length - 1) setPaso(paso + 1)
        else guardar()
      }}
    >
      {paso === 0 && (
        <Bloque
          titulo="Información del proyecto"
          nota="Con estos datos las personas encuentran el proyecto."
        >
          <Segmentado
            label="Etapa del proyecto"
            value={d.etapa}
            opciones={ETAPAS_PROYECTO}
            onChange={poner("etapa")}
          />
          <div className={rejilla}>
            <Texto
              id="nombre"
              label="Nombre del proyecto"
              value={d.nombre}
              onChange={poner("nombre")}
            />
            <Texto
              id="constructora"
              label="Constructora"
              value={d.constructora}
              onChange={poner("constructora")}
            />
            <Lista
              id="ciudad"
              label="Ciudad"
              value={d.ciudad}
              opciones={CIUDADES}
              onChange={(v) => poner("ciudad")(v as Datos["ciudad"])}
            />
            <Texto
              id="comuna"
              label="Comuna (opcional)"
              value={d.comuna}
              onChange={poner("comuna")}
            />
            <Texto
              id="barrio"
              label="Barrio"
              value={d.barrio}
              onChange={poner("barrio")}
            />
            <Texto
              id="direccion"
              label="Dirección"
              value={d.direccion}
              onChange={poner("direccion")}
              ayuda="Solo la ve Serrano; en la publicación se muestra la zona."
            />
            <Lista
              id="estrato"
              label="Estrato"
              value={d.estrato}
              opciones={numeros(1, 6)}
              onChange={poner("estrato")}
            />
            {!inmediata && (
              <Lista
                id="entrega"
                label="Fecha estimada de entrega"
                value={d.entrega}
                opciones={[...new Set([...ENTREGAS, d.entrega])].filter(
                  (e) => e !== LISTO
                )}
                onChange={poner("entrega")}
              />
            )}
            <Contador
              label="Torres"
              min={1}
              value={d.torres}
              onChange={poner("torres")}
            />
            <Contador
              label="Pisos por torre"
              min={1}
              max={40}
              value={d.pisos}
              onChange={poner("pisos")}
            />
          </div>
          <Parrafo
            id="descripcion"
            label="Descripción"
            value={d.descripcion}
            onChange={poner("descripcion")}
            ayuda="Mínimo 120 caracteres. Sin teléfonos ni correos."
          />
          <Casillas
            titulo="Zonas comunes (opcional)"
            opciones={AMENIDADES}
            marcadas={d.zonas}
            onChange={poner("zonas")}
          />
        </Bloque>
      )}

      {paso === 1 && (
        <>
          <Bloque
            titulo={`Tipologías (${d.tipologias.length})`}
            nota="Una tipología es un tipo de unidad que se repite. Indica en qué pisos está y cuánto cuesta ahí."
          >
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {d.tipologias.map((t, n) => {
                const precios = t.grupos.map((g) => g.precio).filter(Boolean)
                const completa =
                  !!t.nombre.trim() && t.area > 0 && cuantos(t) > 0
                return (
                  <li key={n}>
                    <button
                      type="button"
                      aria-pressed={t === tip}
                      onClick={() => setSel(n)}
                      className={cn(
                        "flex h-full w-full cursor-pointer flex-col gap-1 rounded-xl border border-border bg-background p-4 text-left text-sm hover:border-primary",
                        t === tip &&
                          "border-primary bg-muted shadow-[inset_0_0_0_1px_var(--primary)]"
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <b className="text-base">{t.nombre || "Sin nombre"}</b>
                        <Badge variant={completa ? "success" : "info"}>
                          {completa ? "Completa" : "Incompleta"}
                        </Badge>
                      </span>
                      <span>
                        {t.area || "—"} m² · {t.alcobas} hab. · {t.banos} baños
                      </span>
                      <span className="text-muted-foreground">
                        {cuantos(t)} inmuebles
                      </span>
                      <span className="font-semibold">
                        {precios.length
                          ? `Desde ${pesos(Math.min(...precios))}`
                          : "Sin precio"}
                      </span>
                    </button>
                  </li>
                )
              })}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    poner("tipologias")([
                      ...d.tipologias,
                      tipologia(d.tipologias.length, d.pisos),
                    ])
                    setSel(d.tipologias.length)
                  }}
                  className="flex h-full min-h-24 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input font-semibold hover:border-primary"
                >
                  <Plus aria-hidden className="size-4" />
                  Agregar tipología
                </button>
              </li>
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  poner("tipologias")([
                    ...d.tipologias,
                    { ...tip, nombre: `${tip.nombre} (copia)` },
                  ])
                  setSel(d.tipologias.length)
                }}
              >
                Duplicar
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={d.tipologias.length < 2}
                onClick={() => {
                  poner("tipologias")(d.tipologias.filter((t) => t !== tip))
                  setSel(0)
                }}
              >
                Eliminar tipología
              </Button>
            </div>
            <div className={rejilla}>
              <Texto
                id="t-nombre"
                label="Nombre de la tipología"
                value={tip.nombre}
                onChange={(v) => cambiar({ nombre: v })}
              />
              <Texto
                id="t-area"
                label="Área privada (m²)"
                inputMode="numeric"
                value={tip.area ? String(tip.area) : ""}
                onChange={(v) => cambiar({ area: Number(digitos(v)) })}
              />
              <Texto
                id="t-construida"
                label="Área construida (m²) (opcional)"
                inputMode="numeric"
                value={tip.areaConstruida ? String(tip.areaConstruida) : ""}
                onChange={(v) =>
                  cambiar({ areaConstruida: Number(digitos(v)) })
                }
              />
              <Contador
                label="Habitaciones"
                value={tip.alcobas}
                onChange={(v) => cambiar({ alcobas: v })}
              />
              <Contador
                label="Baños"
                value={tip.banos}
                onChange={(v) => cambiar({ banos: v })}
              />
              <Contador
                label="Parqueaderos"
                value={tip.parqueaderos}
                onChange={(v) => cambiar({ parqueaderos: v })}
              />
              <Lista
                id="t-balcon"
                label="Balcón o terraza"
                value={tip.balcon}
                opciones={["Sin balcón", "Balcón", "Terraza"]}
                onChange={(v) => cambiar({ balcon: v })}
              />
              <Segmentado
                label="Depósito"
                value={tip.deposito}
                opciones={SI_NO}
                onChange={(v) => cambiar({ deposito: v })}
              />
              <Segmentado
                label="Alcoba de servicio"
                value={tip.servicio}
                opciones={SI_NO}
                onChange={(v) => cambiar({ servicio: v })}
              />
              <Dinero
                id="t-admin"
                label="Administración mensual"
                value={tip.administracion}
                onChange={(v) => cambiar({ administracion: v })}
                ayuda="Si no aplica, déjalo vacío."
              />
              <Field>
                <Label htmlFor="t-plano">Plano</Label>
                <input
                  id="t-plano"
                  type="file"
                  accept=".pdf,image/jpeg,image/png"
                  className="text-sm"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) cambiar({ plano: f.name })
                  }}
                />
                <span className="text-sm text-muted-foreground">
                  {tip.plano || "Sin plano todavía"}
                </span>
              </Field>
            </div>

            <h3 className="text-lg">Dónde está y cuánto cuesta</h3>
            <p className="text-sm text-muted-foreground">
              Los apartamentos son los del piso, por ejemplo 01 y 02: en el piso
              8 serían el 801 y el 802.
            </p>
            {tip.grupos.map((g, n) => (
              <fieldset
                key={n}
                className="flex flex-col gap-3 rounded-lg border border-border p-4"
              >
                <legend className="sr-only">Grupo {n + 1}</legend>
                <div className="flex items-center justify-between gap-3">
                  <b className="text-sm">
                    Grupo {n + 1} · {cuentaGrupo(g, d.torres)} inmuebles
                  </b>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={tip.grupos.length < 2}
                    aria-label={`Quitar el grupo ${n + 1}`}
                    onClick={() =>
                      cambiar({
                        grupos: tip.grupos.filter((_, m) => m !== n),
                      })
                    }
                  >
                    <Trash2 aria-hidden />
                    Quitar
                  </Button>
                </div>
                <div className={rejilla}>
                  <Lista
                    id={`g-torre-${n}`}
                    label="Torre"
                    value={g.torre ? `Torre ${g.torre}` : "Todas"}
                    opciones={[
                      "Todas",
                      ...numeros(1, d.torres).map((t) => `Torre ${t}`),
                    ]}
                    onChange={(v) =>
                      cambiarGrupo(n, { torre: Number(digitos(v)) })
                    }
                  />
                  <Lista
                    id={`g-desde-${n}`}
                    label="Desde el piso"
                    value={String(g.desde)}
                    opciones={numeros(1, d.pisos)}
                    onChange={(v) =>
                      cambiarGrupo(n, {
                        desde: Number(v),
                        hasta: Math.max(g.hasta, Number(v)),
                      })
                    }
                  />
                  <Lista
                    id={`g-hasta-${n}`}
                    label="Hasta el piso"
                    value={String(g.hasta)}
                    opciones={numeros(g.desde, d.pisos)}
                    onChange={(v) => cambiarGrupo(n, { hasta: Number(v) })}
                  />
                  <Texto
                    id={`g-aptos-${n}`}
                    label="Apartamentos en el piso"
                    placeholder="01, 02"
                    value={g.aptos}
                    onChange={(v) => cambiarGrupo(n, { aptos: v })}
                  />
                  <Dinero
                    id={`g-precio-${n}`}
                    label="Precio de cada uno"
                    value={g.precio}
                    onChange={(v) => cambiarGrupo(n, { precio: v })}
                  />
                </div>
              </fieldset>
            ))}
            <Button
              type="button"
              variant="outline"
              className="self-start"
              onClick={() =>
                cambiar({ grupos: [...tip.grupos, grupo(d.pisos)] })
              }
            >
              <Plus aria-hidden />
              Agregar otro grupo de pisos
            </Button>
          </Bloque>

          <Bloque
            titulo={`Inmuebles del proyecto (${total})`}
            nota="Así quedan identificados. Cada apartamento debe aparecer una sola vez."
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              aria-expanded={verLista}
              onClick={() => setVerLista((v) => !v)}
            >
              {verLista ? "Ocultar lista" : "Ver lista"}
            </Button>
            {verLista && (
              <div className="max-h-80 overflow-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-muted text-left">
                    <tr>
                      {[
                        "Torre",
                        "Piso",
                        "Apartamento",
                        "Tipología",
                        "Precio",
                      ].map((h) => (
                        <th key={h} scope="col" className="px-3 py-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {inmueblesDelProyecto().map((u) => (
                      <tr key={u.clave} className="border-t border-border">
                        <td className="px-3 py-2">{u.torre}</td>
                        <td className="px-3 py-2">{u.piso}</td>
                        <td className="px-3 py-2">{u.apto}</td>
                        <td className="px-3 py-2">{u.tipologia}</td>
                        <td className="px-3 py-2">{pesos(u.precio)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Bloque>

          <Bloque titulo="Información financiera">
            <div className={rejilla}>
              <Dinero
                id="separacion"
                label="Valor de la separación"
                value={d.separacion}
                onChange={poner("separacion")}
              />
              <Lista
                id="cuotaInicial"
                label="Cuota inicial"
                value={d.cuotaInicial}
                opciones={[
                  "20 % del valor",
                  "30 % del valor",
                  "40 % del valor",
                ]}
                onChange={poner("cuotaInicial")}
              />
              <Lista
                id="cuotasObra"
                label="Cuotas durante la obra"
                value={d.cuotasObra}
                opciones={[
                  "12 cuotas mensuales",
                  "24 cuotas mensuales",
                  "36 cuotas mensuales",
                ]}
                onChange={poner("cuotasObra")}
              />
              <Texto
                id="fiduciaria"
                label="Entidad fiduciaria"
                value={d.fiduciaria}
                onChange={poner("fiduciaria")}
              />
              <Calculado
                label="Gastos notariales, 0,27 %"
                valor={desde ? pesos(Math.round(desde * 0.0027)) : "—"}
                ayuda="Mitad del total, sobre el precio más bajo."
              />
              <Calculado
                label="Retención en la fuente, 1 %"
                valor={desde ? pesos(Math.round(desde * 0.01)) : "—"}
                ayuda="La paga el vendedor."
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["credito", "Acepta crédito hipotecario"],
                  ["leasing", "Acepta leasing habitacional"],
                  ["subsidios", "Aplica a subsidios de vivienda"],
                  ["ahorro", "Aplica ahorro programado (AFC)"],
                ] as const
              ).map(([k, t]) => (
                <Casilla key={k} label={t} checked={d[k]} onChange={poner(k)} />
              ))}
            </div>
          </Bloque>
        </>
      )}

      {paso === 2 && (
        <>
          <Bloque titulo="Datos de contacto">
            <div className={rejilla}>
              <Texto
                id="nombreC"
                label="Nombre"
                value={d.nombreC}
                onChange={poner("nombreC")}
              />
              <Texto
                id="apellidoC"
                label="Apellido"
                value={d.apellidoC}
                onChange={poner("apellidoC")}
              />
              <Texto
                id="correoC"
                label="Correo electrónico (opcional)"
                type="email"
                value={d.correoC}
                onChange={poner("correoC")}
              />
              <Texto
                id="telefonoC"
                label="Teléfono"
                type="tel"
                value={d.telefonoC}
                onChange={poner("telefonoC")}
              />
            </div>
          </Bloque>
          <Bloque titulo="Representante legal">
            <Segmentado
              label="¿Esta persona es el representante legal de la constructora?"
              value={d.propio}
              opciones={SI_NO}
              onChange={poner("propio")}
            />
            {!propio && (
              <div className={rejilla}>
                <Texto
                  id="nombreR"
                  label="Nombre del representante"
                  value={d.nombreR}
                  onChange={poner("nombreR")}
                />
                <Texto
                  id="apellidoR"
                  label="Apellido del representante"
                  value={d.apellidoR}
                  onChange={poner("apellidoR")}
                />
                <Lista
                  id="tipoDoc"
                  label="Tipo de documento"
                  value={d.tipoDoc}
                  opciones={TIPOS_DOCUMENTO}
                  onChange={poner("tipoDoc")}
                />
                <Texto
                  id="documento"
                  label="Número de documento"
                  inputMode="numeric"
                  value={d.documento}
                  onChange={(v) => poner("documento")(digitos(v))}
                />
                <Texto
                  id="telefonoR"
                  label="Teléfono del representante"
                  type="tel"
                  value={d.telefonoR}
                  onChange={poner("telefonoR")}
                />
                <Texto
                  id="correoR"
                  label="Correo del representante (opcional)"
                  type="email"
                  value={d.correoR}
                  onChange={poner("correoR")}
                />
              </div>
            )}
            <Parrafo
              id="observaciones"
              label="Observaciones (opcional)"
              value={d.observaciones}
              onChange={poner("observaciones")}
            />
          </Bloque>
          {!proyecto && permisos.asignar && (
            <Bloque titulo="Asesoría">
              <div className={rejilla}>
                <Lista
                  id="asesor"
                  label="Persona que lleva la asesoría"
                  value={
                    asesores
                      .filter((u) => u.id === asignado)
                      .map(nombreCompleto)[0] ?? ""
                  }
                  opciones={asesores.map(nombreCompleto)}
                  onChange={(v) =>
                    poner("asesor")(
                      asesores.find((u) => nombreCompleto(u) === v)?.id ?? ""
                    )
                  }
                />
              </div>
            </Bloque>
          )}
        </>
      )}

      {paso === 3 && (
        <Bloque
          titulo="Documentos y fotografías"
          nota="Los documentos sirven para comprobar que el proyecto puede venderse. Las fotografías son opcionales."
        >
          <h3 className="text-lg">Del proyecto</h3>
          <Documentos
            lista={DOCS_PROYECTO}
            subidos={d.documentos}
            onSubir={subir}
          />
          <h3 className="text-lg">De la constructora</h3>
          <Documentos
            lista={
              propio
                ? DOCS_CONSTRUCTORA
                : [
                    ...DOCS_CONSTRUCTORA,
                    [PODER_PROYECTO, "Obligatorio · PDF o foto"] as const,
                  ]
            }
            subidos={d.documentos}
            onSubir={subir}
          />
          <SubirFotos fotos={d.fotos} onChange={poner("fotos")} />
        </Bloque>
      )}

      {paso === 4 && (
        <>
          <Resumen
            titulo="Proyecto"
            paso={0}
            onEditar={ir}
            datos={[
              ["Nombre", d.nombre],
              ["Constructora", d.constructora],
              ["Etapa", d.etapa],
              ["Entrega", inmediata ? "Inmediata" : d.entrega],
              ["Ciudad", d.ciudad],
              ["Barrio", d.barrio],
              ["Torres", String(d.torres)],
              ["Pisos por torre", String(d.pisos)],
              ["Zonas comunes", String(d.zonas.length)],
            ]}
          />
          <Resumen
            titulo="Tipologías y precios"
            paso={1}
            onEditar={ir}
            datos={[
              ...d.tipologias.map((t): [string, string] => [
                t.nombre,
                `${t.area} m² · ${cuantos(t)} inmuebles · desde ${pesos(Math.min(...t.grupos.map((g) => g.precio)))}`,
              ]),
              ["Separación", pesos(d.separacion)],
              ["Cuota inicial", d.cuotaInicial],
            ]}
          />
          <Resumen
            titulo="Contacto y representante"
            paso={2}
            onEditar={ir}
            datos={[
              ["Contacto", `${d.nombreC} ${d.apellidoC}`],
              ["Teléfono", d.telefonoC],
              [
                "Representante legal",
                propio ? "El contacto" : `${d.nombreR} ${d.apellidoR}`,
              ],
            ]}
          />
          <Resumen
            titulo="Documentos y fotografías"
            paso={3}
            onEditar={ir}
            datos={[
              ["Documentos", String(d.documentos.length)],
              ["Fotografías", String(d.fotos.length)],
            ]}
          />
          <Casilla
            label="Confirmo que la información es la que entregó la constructora."
            checked={declaro}
            onChange={setDeclaro}
          />
        </>
      )}
    </Asistente>
  )
}
