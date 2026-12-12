"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useRef, useState } from "react"

import {
  Campo,
  Casilla,
  Etiqueta,
  MensajeError,
} from "@/components/panel/campo"
import { MapaSede } from "@/components/panel/mapa-sede"
import { PageHead } from "@/components/panel/page-head"
import { SinInmueble } from "@/components/panel/sin-inmueble"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Label, Select } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { dejarAviso } from "@/lib/aviso"
import {
  asesoresDe,
  CARACTERISTICAS,
  conDisponibilidad,
  disponibilidadesDe,
  EN_EL_SITIO,
  ESTADOS_FISICOS,
  estaPublicado,
  ETIQUETAS,
  guardarInmueble,
  inmuebles,
  noSeVe,
  OFERTA_PENDIENTE,
  permisosInmuebles,
  PROPIETARIOS,
  PROYECTOS,
  requisitos,
  siguienteCodigo,
  TIPOS_INMUEBLE,
  ZONAS,
  type Ciudad,
  type Disponibilidad,
  type EnElSitio,
  type Inmueble,
} from "@/lib/inmuebles"
import { CIUDADES } from "@/lib/sedes"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

export function NuevoInmueble() {
  const { usuario: yo, puede } = useSesion()
  if (!permisosInmuebles(yo, puede).crear)
    return <SinPermiso seccion="Inmuebles" />
  return <Formulario />
}

export function ModificarInmueble() {
  const { usuario: yo, puede } = useSesion()
  const id = useSearchParams().get("id")
  const existente = inmuebles.useValor().find((i) => i.id === id)
  const permisos = permisosInmuebles(yo, puede)
  if (!permisos.seccion) return <SinPermiso seccion="Inmuebles" />
  if (!existente) return <SinInmueble />
  if (!permisos.modificar(existente))
    return <SinPermiso seccion="Modificar este inmueble" />
  return <Formulario key={existente.id} existente={existente} />
}

/* --- Lectura de lo que se escribe --- */

const entero = (s: string) => Number(s.replace(/\D/g, "")) || 0
const conPuntos = (s: string) => {
  const n = entero(s.slice(0, 18))
  return n ? `$ ${n.toLocaleString("es-CO")}` : ""
}
/** Número con decimales (coma o punto). `NaN` si no se entiende. */
const decimal = (s: string) =>
  /^-?\d+([.,]\d+)?$/.test(s.trim()) ? Number(s.trim().replace(",", ".")) : NaN
const texto = (n?: number) => (n === undefined ? "" : String(n))
const dinero = (n?: number) => (n ? conPuntos(String(n)) : "")
const opcional = (s: string) => (s.trim() ? decimal(s) : undefined)

function valoresDe(i?: Inmueble) {
  return {
    tipo: i?.tipo ?? "Casa",
    ciudad: (i?.ciudad ?? "Bucaramanga") as Ciudad,
    zona: i?.zona ?? ZONAS.Bucaramanga[0],
    direccion: i?.direccion ?? "",
    precioVenta: dinero(i?.precioVenta),
    precioArriendo: dinero(i?.precioArriendo),
    administracion: dinero(i?.administracion),
    areaTotal: texto(i?.areaTotal),
    areaConstruida: texto(i?.areaConstruida),
    areaPrivada: texto(i?.areaPrivada),
    alcobas: texto(i?.alcobas),
    banos: texto(i?.banos),
    garajes: texto(i?.garajes),
    estrato: String(i?.estrato ?? 4),
    estado: i?.estado ?? "Usado",
    anio: texto(i?.anio),
    piso: texto(i?.piso),
    latitud: texto(i?.latitud),
    longitud: texto(i?.longitud),
    descripcion: i?.descripcion ?? "",
    descripcionEn: i?.descripcionEn ?? "",
    video: i?.video ?? "",
    recorrido: i?.recorrido ?? "",
    etiqueta: i?.etiqueta ?? "",
    proyecto: i?.proyecto ?? "",
    tipologia: i?.tipologia ?? "",
  }
}
type Valores = ReturnType<typeof valoresDe>
type Errores = Partial<
  Record<
    keyof Valores | "titulo" | "negocio" | "disponibilidad" | "sitio",
    string
  >
>

function Formulario({ existente }: { existente?: Inmueble }) {
  const router = useRouter()
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosInmuebles(yo, puede)
  const equipo = usuarios.useValor()
  const puedeDisponibilidad = puede("cambiar-la-disponibilidad")

  const elegibles = asesoresDe(equipo)
  /* Quien ya lo lleva sigue en la lista aunque no sea asesor. */
  const asesores = [
    ...elegibles,
    ...equipo.filter(
      (u) => u.id === existente?.asesor && !elegibles.includes(u)
    ),
  ]
  const asesorInicial =
    existente?.asesor ??
    (!permisos.asignar || asesores.some((u) => u.id === yo?.id)
      ? yo?.id
      : asesores[0]?.id) ??
    ""
  /* Sin permiso para asignar, quien crea puede no estar en la lista. */
  const opcionesAsesor =
    yo && asesorInicial === yo.id && !asesores.some((u) => u.id === yo.id)
      ? [yo, ...asesores]
      : asesores

  const [v, setV] = useState(() => valoresDe(existente))
  /* `null`: el título se arma solo. */
  const [titulo, setTitulo] = useState<string | null>(existente?.titulo ?? null)
  const [venta, setVenta] = useState(
    existente ? existente.precioVenta !== undefined : true
  )
  const [arriendo, setArriendo] = useState(
    existente?.precioArriendo !== undefined
  )
  const [caracteristicas, setCaracteristicas] = useState(
    existente?.caracteristicas ?? []
  )
  const [punto, setPunto] = useState(existente?.punto)
  const [disponibilidad, setDisponibilidad] = useState<Disponibilidad>(
    existente?.disponibilidad ?? "Disponible"
  )
  const [sitio, setSitio] = useState<EnElSitio>(existente?.sitio ?? "Borrador")
  const [aPortales, setAPortales] = useState(existente?.aPortales ?? false)
  const [propietario, setPropietario] = useState(
    existente?.propietario ?? PROPIETARIOS[0]
  )
  const [asesor, setAsesor] = useState(asesorInicial)
  const [errores, setErrores] = useState<Errores>({})
  const formulario = useRef<HTMLFormElement>(null)

  const lote = v.tipo === "Lote"
  const negocio =
    venta && arriendo
      ? "venta y arriendo"
      : venta
        ? "venta"
        : arriendo
          ? "arriendo"
          : ""
  const automatico = [v.tipo, negocio, v.zona].filter(Boolean).join(" en ")
  const tituloVisible = titulo ?? automatico
  const opcionesDisponibilidad = disponibilidadesDe({
    precioVenta: venta ? 1 : undefined,
    precioArriendo: arriendo ? 1 : undefined,
  })
  const tipologias = PROYECTOS.find((p) => p.nombre === v.proyecto)?.tipologias

  const poner =
    (campo: keyof Valores, limpiar?: (s: string) => string) =>
    (e: { target: { value: string } }) => {
      const valor = limpiar ? limpiar(e.target.value) : e.target.value
      setV((x) => ({ ...x, [campo]: valor }))
    }

  const campo = (
    id: keyof Valores,
    label: string,
    extra?: React.ComponentProps<"input"> & { ayuda?: string },
    limpiar?: (s: string) => string
  ) => (
    <Campo
      id={id}
      label={label}
      value={v[id]}
      onChange={poner(id, limpiar)}
      error={errores[id]}
      {...extra}
    />
  )
  const numero = { inputMode: "numeric" as const }

  function negocioMarcado(cual: "venta" | "arriendo", marcado: boolean) {
    const quedaVenta = cual === "venta" ? marcado : venta
    const quedaArriendo = cual === "arriendo" ? marcado : arriendo
    if (cual === "venta") setVenta(marcado)
    else setArriendo(marcado)
    if (
      (disponibilidad === "Vendido" && !quedaVenta) ||
      (disponibilidad === "Arrendado" && !quedaArriendo)
    )
      setDisponibilidad("Disponible")
  }

  function cambiarDisponibilidad(d: Disponibilidad) {
    setDisponibilidad(d)
    if (noSeVe(d)) {
      if (estaPublicado(sitio)) setSitio("Oculto")
      setAPortales(false)
    }
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault()
    const n: Errores = {}
    if (!tituloVisible.trim()) n.titulo = "Escribe el título."
    if (!v.direccion.trim()) n.direccion = "Escribe la dirección."
    if (!venta && !arriendo)
      n.negocio = "Marca en venta, en arriendo o las dos."
    if (venta && !entero(v.precioVenta))
      n.precioVenta = "Escribe el precio de venta."
    if (arriendo && !entero(v.precioArriendo))
      n.precioArriendo = "Escribe el canon mensual."
    const area = (id: "areaTotal" | "areaConstruida", falta: string) => {
      if (!(decimal(v[id]) > 0)) n[id] = falta
    }
    area("areaTotal", "Escribe el área total en metros cuadrados.")
    if (!lote) {
      area("areaConstruida", "Escribe el área construida en metros cuadrados.")
      if (v.areaPrivada.trim() && !(decimal(v.areaPrivada) > 0))
        n.areaPrivada = "Revisa el área privada."
      for (const [id, nombre] of [
        ["alcobas", "alcobas"],
        ["banos", "baños"],
        ["garajes", "garajes"],
      ] as const)
        if (!/^\d{1,2}$/.test(v[id].trim()))
          n[id] = `Escribe cuántos ${nombre} tiene (0 si no hay).`.replace(
            "cuántos alcobas",
            "cuántas alcobas"
          )
      const hoy = new Date().getFullYear()
      if (
        v.anio.trim() &&
        !(
          /^\d{4}$/.test(v.anio.trim()) &&
          +v.anio >= 1800 &&
          +v.anio <= hoy + 5
        )
      )
        n.anio = "Revisa el año de construcción."
      if (v.piso.trim() && !/^\d{1,3}$/.test(v.piso.trim()))
        n.piso = "Escribe el piso en números."
    }
    const lat = opcional(v.latitud)
    const lon = opcional(v.longitud)
    if (lat !== undefined && !(Math.abs(lat) <= 90))
      n.latitud = "La latitud va entre -90 y 90."
    if (lon !== undefined && !(Math.abs(lon) <= 180))
      n.longitud = "La longitud va entre -180 y 180."
    if (lat !== undefined && lon === undefined)
      n.longitud = "Escribe también la longitud."
    if (lon !== undefined && lat === undefined)
      n.latitud = "Escribe también la latitud."
    if (!v.descripcion.trim())
      n.descripcion = "Escribe la descripción en español."
    for (const id of ["video", "recorrido"] as const)
      if (v[id].trim() && !/^https?:\/\/[^\s.]+\.\S+$/i.test(v[id].trim()))
        n[id] = "Pega el enlace completo, empezando por https://"
    if (
      disponibilidad === "Vendido" &&
      existente?.disponibilidad !== "Vendido" &&
      existente?.ofertaEnRevision
    )
      n.disponibilidad = OFERTA_PENDIENTE

    const codigo = existente?.id ?? siguienteCodigo(inmuebles.leer())
    const numeroDe = (s: string) => (lote ? undefined : opcional(s))
    const borrador: Inmueble = {
      ...existente,
      id: codigo,
      titulo: tituloVisible.trim(),
      tipo: v.tipo,
      ciudad: v.ciudad,
      zona: v.zona,
      direccion: v.direccion.trim(),
      precioVenta: venta ? entero(v.precioVenta) : undefined,
      precioArriendo: arriendo ? entero(v.precioArriendo) : undefined,
      administracion: entero(v.administracion) || undefined,
      areaTotal: decimal(v.areaTotal),
      areaConstruida: numeroDe(v.areaConstruida),
      areaPrivada: numeroDe(v.areaPrivada),
      alcobas: numeroDe(v.alcobas),
      banos: numeroDe(v.banos),
      garajes: numeroDe(v.garajes),
      estrato: Number(v.estrato),
      estado: v.estado,
      anio: numeroDe(v.anio),
      piso: numeroDe(v.piso),
      caracteristicas: CARACTERISTICAS.filter((c) =>
        caracteristicas.includes(c)
      ),
      punto,
      latitud: lat,
      longitud: lon,
      descripcion: v.descripcion.trim(),
      descripcionEn: v.descripcionEn.trim() || undefined,
      video: v.video.trim() || undefined,
      recorrido: v.recorrido.trim() || undefined,
      disponibilidad,
      sitio,
      etiqueta: v.etiqueta || undefined,
      aPortales,
      portales:
        aPortales && estaPublicado(sitio) ? (existente?.portales ?? 0) : 0,
      propietario,
      asesor,
      proyecto: v.proyecto || undefined,
      tipologia: (v.proyecto && v.tipologia) || undefined,
      fotos: existente?.fotos ?? [],
      visitas: existente?.visitas ?? 0,
      orden: existente?.orden ?? Number(codigo.slice(3)),
    }
    if (estaPublicado(sitio)) {
      const faltan = requisitos(borrador).filter((r) => !r.listo)
      if (noSeVe(disponibilidad))
        n.sitio = `Con ${disponibilidad} no se muestra en el sitio.`
      else if (faltan.length)
        n.sitio = `Para publicarlo falta: ${faltan.map((r) => r.nombre.toLowerCase()).join(", ")}.`
    }

    setErrores(n)
    if (Object.keys(n).length) {
      requestAnimationFrame(() => {
        const primero = formulario.current?.querySelector<HTMLElement>(
          '[aria-invalid="true"], [role="alert"]'
        )
        primero?.scrollIntoView({ block: "center" })
        primero?.focus({ preventScroll: true })
      })
      return
    }

    guardarInmueble(conDisponibilidad(borrador, disponibilidad))
    dejarAviso(
      existente
        ? "Guardamos los cambios del inmueble."
        : sitio === "Borrador"
          ? "Creamos el inmueble como Borrador. Súbele fotos para poder publicarlo."
          : "Creamos el inmueble."
    )
    router.push(`/inmuebles/ficha?id=${codigo}`)
  }

  const seleccion = (
    id: keyof Valores,
    label: string,
    opciones: readonly string[]
  ) => (
    <Field>
      <Label htmlFor={id}>{label}</Label>
      <Select id={id} value={v[id]} onChange={poner(id)}>
        {opciones.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </Select>
    </Field>
  )

  const parrafo = (
    id: "descripcion" | "descripcionEn",
    label: string,
    placeholder?: string
  ) => (
    <Field>
      <Label htmlFor={id} className="whitespace-normal">
        <Etiqueta texto={label} />
      </Label>
      <Textarea
        id={id}
        rows={3}
        lang={id === "descripcionEn" ? "en" : undefined}
        placeholder={placeholder}
        aria-invalid={!!errores[id]}
        aria-describedby={errores[id] ? `${id}-error` : undefined}
        value={v[id]}
        onChange={poner(id)}
      />
      <MensajeError id={`${id}-error`}>{errores[id]}</MensajeError>
    </Field>
  )

  const volver = existente
    ? `/inmuebles/ficha?id=${existente.id}`
    : "/inmuebles"

  return (
    <>
      <PageHead
        title={existente ? "Modificar inmueble" : "Nuevo inmueble"}
        subtitle={
          existente
            ? `${existente.id} · ${existente.titulo}`
            : "Para modificar un inmueble se usa esta misma pantalla."
        }
      />
      <form
        ref={formulario}
        noValidate
        onSubmit={guardar}
        className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="flex min-w-0 flex-col gap-5">
          <Bloque titulo="Identificación">
            <Campo
              id="titulo"
              label="Título"
              ayuda="Se arma solo con el tipo y la zona; puedes cambiarlo."
              error={errores.titulo}
              value={tituloVisible}
              onChange={(e) => setTitulo(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              {seleccion("tipo", "Tipo", TIPOS_INMUEBLE)}
              <Field>
                <Label htmlFor="ciudad">Ciudad</Label>
                <Select
                  id="ciudad"
                  value={v.ciudad}
                  onChange={(e) => {
                    const ciudad = e.target.value as Ciudad
                    setV((x) => ({ ...x, ciudad, zona: ZONAS[ciudad][0] }))
                  }}
                >
                  {CIUDADES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              {seleccion("zona", "Zona o barrio", ZONAS[v.ciudad])}
              {campo("direccion", "Dirección")}
            </div>
          </Bloque>

          <Bloque titulo="Negocio y precio" nota="Marca una opción o las dos.">
            <div
              role="group"
              aria-label="Negocio"
              aria-describedby={errores.negocio ? "negocio-error" : undefined}
              className="flex flex-wrap gap-x-6 gap-y-2"
            >
              <Casilla
                label="En venta"
                checked={venta}
                onChange={(m) => negocioMarcado("venta", m)}
              />
              <Casilla
                label="En arriendo"
                checked={arriendo}
                onChange={(m) => negocioMarcado("arriendo", m)}
              />
            </div>
            <MensajeError id="negocio-error">{errores.negocio}</MensajeError>
            <div className="grid items-start gap-4 sm:grid-cols-2">
              {venta &&
                campo(
                  "precioVenta",
                  "Precio de venta",
                  { ...numero, ayuda: "En pesos colombianos." },
                  conPuntos
                )}
              {arriendo &&
                campo(
                  "precioArriendo",
                  "Canon mensual",
                  { ...numero, ayuda: "En pesos colombianos." },
                  conPuntos
                )}
              {campo(
                "administracion",
                "Administración mensual (opcional)",
                numero,
                conPuntos
              )}
            </div>
          </Bloque>

          <Bloque titulo="Características físicas">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,215px),1fr))] items-start gap-4">
              {campo("areaTotal", "Área total (m²)", { inputMode: "decimal" })}
              {!lote && (
                <>
                  {campo("areaConstruida", "Área construida (m²)", {
                    inputMode: "decimal",
                  })}
                  {campo("areaPrivada", "Área privada (m²) (opcional)", {
                    inputMode: "decimal",
                  })}
                  {campo("alcobas", "Alcobas", numero)}
                  {campo("banos", "Baños", numero)}
                  {campo("garajes", "Garajes", numero)}
                </>
              )}
              {seleccion("estrato", "Estrato", ["6", "5", "4", "3", "2", "1"])}
              {seleccion("estado", "Estado", ESTADOS_FISICOS)}
              {!lote && (
                <>
                  {campo("anio", "Año de construcción (opcional)", numero)}
                  {campo("piso", "Piso (opcional)", numero)}
                </>
              )}
            </div>
          </Bloque>

          <Bloque
            titulo="Características"
            nota={`${caracteristicas.length} ${caracteristicas.length === 1 ? "seleccionada" : "seleccionadas"}`}
          >
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,170px),1fr))] gap-x-4 gap-y-2">
              {CARACTERISTICAS.map((c) => (
                <Casilla
                  key={c}
                  label={c}
                  checked={caracteristicas.includes(c)}
                  onChange={(m) =>
                    setCaracteristicas((x) =>
                      m ? [...x, c] : x.filter((y) => y !== c)
                    )
                  }
                />
              ))}
            </div>
          </Bloque>

          <Bloque
            titulo="Ubicación en el mapa"
            nota="Mueve el marcador al punto exacto."
          >
            <MapaSede
              punto={punto}
              onChange={setPunto}
              guia={{
                puesto: v.direccion.trim() || "Arrastra el marcador",
                vacio: "Pulsa el mapa donde queda el inmueble",
              }}
            />
            <div className="grid items-start gap-4 sm:grid-cols-2">
              {campo("latitud", "Latitud (opcional)", { inputMode: "text" })}
              {campo("longitud", "Longitud (opcional)", { inputMode: "text" })}
            </div>
          </Bloque>

          <Bloque titulo="Descripción">
            {parrafo("descripcion", "En español")}
            {parrafo(
              "descripcionEn",
              "En inglés (opcional)",
              "Si la dejas vacía, el sitio en inglés muestra la descripción en español"
            )}
          </Bloque>

          <Bloque titulo="Video y recorrido">
            <div className="grid items-start gap-4 sm:grid-cols-2">
              {campo("video", "Enlace del video (opcional)", {
                type: "url",
                placeholder: "https://",
              })}
              {campo("recorrido", "Recorrido 360 (opcional)", {
                type: "url",
                placeholder: "https://",
              })}
            </div>
          </Bloque>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Bloque titulo="Publicación">
            <Field>
              <Label htmlFor="disponibilidad">Disponibilidad</Label>
              <Select
                id="disponibilidad"
                disabled={!puedeDisponibilidad}
                aria-invalid={!!errores.disponibilidad}
                aria-describedby={
                  errores.disponibilidad ? "disponibilidad-error" : undefined
                }
                value={disponibilidad}
                onChange={(e) =>
                  cambiarDisponibilidad(e.target.value as Disponibilidad)
                }
              >
                {opcionesDisponibilidad.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </Select>
              <MensajeError id="disponibilidad-error">
                {errores.disponibilidad}
              </MensajeError>
            </Field>
            <Field>
              <Label htmlFor="sitio">En el sitio</Label>
              <Select
                id="sitio"
                disabled={!permisos.publicar}
                aria-invalid={!!errores.sitio}
                aria-describedby={errores.sitio ? "sitio-error" : undefined}
                value={sitio}
                onChange={(e) => setSitio(e.target.value as EnElSitio)}
              >
                {EN_EL_SITIO.filter(
                  (s) => !noSeVe(disponibilidad) || !estaPublicado(s)
                ).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
              {!permisos.publicar && (
                <span className="text-sm text-muted-foreground">
                  No tienes permiso para publicar.
                </span>
              )}
              <MensajeError id="sitio-error">{errores.sitio}</MensajeError>
            </Field>
            <Field>
              <Label htmlFor="etiqueta">
                <Etiqueta texto="Etiqueta (opcional)" />
              </Label>
              <Select
                id="etiqueta"
                value={v.etiqueta}
                onChange={poner("etiqueta")}
              >
                <option value="">Ninguna</option>
                {ETIQUETAS.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </Select>
            </Field>
            <Casilla
              label="Enviar también a los portales"
              disabled={!permisos.publicar || noSeVe(disponibilidad)}
              checked={aPortales}
              onChange={setAPortales}
            />
          </Bloque>

          <Bloque titulo="Responsables">
            <Field>
              <Label htmlFor="propietario">Propietaria o propietario</Label>
              <Select
                id="propietario"
                value={propietario}
                onChange={(e) => setPropietario(e.target.value)}
              >
                {PROPIETARIOS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </Field>
            <Field>
              <Label htmlFor="asesor">Asesoría</Label>
              <Select
                id="asesor"
                disabled={!permisos.asignar}
                value={asesor}
                onChange={(e) => setAsesor(e.target.value)}
              >
                {opcionesAsesor.map((u) => (
                  <option key={u.id} value={u.id}>
                    {nombreCompleto(u)}
                  </option>
                ))}
              </Select>
            </Field>
          </Bloque>

          <Bloque titulo="Proyecto (opcional)">
            <Field>
              <Label htmlFor="proyecto">Conjunto o proyecto</Label>
              <Select
                id="proyecto"
                value={v.proyecto}
                onChange={(e) =>
                  setV((x) => ({
                    ...x,
                    proyecto: e.target.value,
                    tipologia: "",
                  }))
                }
              >
                <option value="">Sin proyecto</option>
                {PROYECTOS.map((p) => (
                  <option key={p.nombre}>{p.nombre}</option>
                ))}
              </Select>
            </Field>
            <Field>
              <Label htmlFor="tipologia">Tipología</Label>
              <Select
                id="tipologia"
                disabled={!tipologias}
                value={v.tipologia}
                onChange={poner("tipologia")}
              >
                <option value="">Sin tipología</option>
                {tipologias?.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
              {!tipologias && (
                <span className="text-sm text-muted-foreground">
                  Elige primero un proyecto.
                </span>
              )}
            </Field>
          </Bloque>

          <div className="flex flex-col gap-3">
            <Button type="submit" className="w-full">
              {existente ? "Guardar cambios" : "Crear inmueble"}
            </Button>
            <Link
              href={volver}
              className={`${buttonVariants({ variant: "outline" })} w-full`}
            >
              Cancelar
            </Link>
            {!existente && (
              <p className="text-center text-sm text-muted-foreground">
                Las fotos se suben en el siguiente paso.
              </p>
            )}
          </div>
        </div>
      </form>
    </>
  )
}

function Bloque({
  titulo,
  nota,
  children,
}: {
  titulo: string
  nota?: string
  children: React.ReactNode
}) {
  return (
    <Card className="gap-4 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-[22px]">
          <Etiqueta texto={titulo} />
        </h2>
        {nota && <p className="text-sm text-muted-foreground">{nota}</p>}
      </div>
      {children}
    </Card>
  )
}
