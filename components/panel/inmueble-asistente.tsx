"use client"

/* Crear y editar inmueble: el diseño y los datos del portal de clientes,
   más lo que solo maneja el equipo. */
import Link from "next/link"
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
import { DatosPropietario } from "@/components/panel/inmueble-cliente"
import { MapaSede } from "@/components/panel/mapa-sede"
import { SinInmueble } from "@/components/panel/sin-inmueble"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { dejarAviso } from "@/lib/aviso"
import { ofertas } from "@/lib/casos"
import { cambiosDeFicha } from "@/lib/historial-fichas"
import {
  asesoresDe,
  CARACTERISTICAS,
  DOCUMENTOS,
  ESTADOS_FISICOS,
  GRAVAMENES,
  guardarInmueble,
  inmuebles,
  OCUPACIONES,
  permisosInmuebles,
  pesos,
  PODER,
  requisitos,
  segunProceso,
  siguienteCodigo,
  VISTAS,
  type Ciudad,
  type Inmueble,
} from "@/lib/inmuebles"
import { CIUDADES } from "@/lib/sedes"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { cn } from "@/lib/utils"

const TIPOS = ["Casa", "Apartamento", "Lote", "Local comercial"]
const AYUDAS = [
  "No mayor a 30 días · PDF",
  "Las páginas de identificación del inmueble · PDF",
  "Por ambos lados · PDF o foto",
  "El del último año · PDF",
  "Solo si está en conjunto o edificio · PDF",
]
const SIN = "Sin indicar"
const SI_NO = ["Sí", "No"] as const
/* Ascensor y depósito tienen su propio control. */
const APARTE = ["Ascensor", "Cuarto útil"]

const digitos = (s: string) => s.replace(/\D/g, "")
const numerico = (s: string) => s.replace(/[^\d.,]/g, "")
const numero = (s: string) => Number(s.replace(",", ".")) || 0
const texto = (n?: number) => (n === undefined ? "" : String(n))

function valores(i?: Inmueble) {
  const marcas = i?.caracteristicas ?? []
  return {
    titulo: i?.titulo ?? "",
    tipo: i?.tipo ?? "Apartamento",
    estado: i?.estado ?? "Usado",
    ciudad: (i?.ciudad ?? CIUDADES[0]) as string,
    comuna: i?.comuna ?? "",
    barrio: i?.zona ?? "",
    conjunto: i?.conjunto ?? "",
    numero: i?.numero ?? "",
    direccion: i?.direccion ?? "",
    estrato: String(i?.estrato ?? 4),
    piso: texto(i?.piso) || "1",
    ascensor: (!i || marcas.includes("Ascensor") ? "Sí" : "No") as "Sí" | "No",
    vista: i?.vista ?? SIN,
    areaPrivada: texto(i?.areaPrivada),
    areaConstruida: texto(i?.areaConstruida),
    areaLote: texto(i?.areaTotal),
    alcobas: i?.alcobas ?? 3,
    banos: i?.banos ?? 2,
    garajes: i?.garajes ?? 1,
    deposito: (marcas.includes("Cuarto útil") ? "Sí" : "No") as "Sí" | "No",
    anio: texto(i?.anio),
    marcas: marcas.filter((c) => !APARTE.includes(c)),
    punto: i?.punto,
    latitud: texto(i?.latitud),
    longitud: texto(i?.longitud),
    cercanos: i?.cercanos ?? "",
    descripcion: i?.descripcion ?? "",
    descripcionEn: i?.descripcionEn ?? "",
    video: i?.video ?? "",
    recorrido: i?.recorrido ?? "",
    enVenta: i ? i.precioVenta !== undefined : true,
    enArriendo: i?.precioArriendo !== undefined,
    venta: i?.precioVenta ?? 0,
    arriendo: i?.precioArriendo ?? 0,
    administracion: i?.administracion ?? 0,
    gravamen: i ? (i.gravamen ?? SIN) : GRAVAMENES[0],
    entidad: i?.entidad ?? "",
    deuda: i?.deuda ?? 0,
    ocupacion: i ? (i.ocupacion ?? SIN) : OCUPACIONES[0],
    canon: i?.canonActual ?? 0,
    entrega: i?.entrega ?? "",
    nombre: "",
    apellido: "",
    correo: "",
    telefono: "",
    propio: "Sí" as "Sí" | "No",
    nombreP: "",
    apellidoP: "",
    tipoDoc: TIPOS_DOCUMENTO[0],
    documento: "",
    telefonoP: "",
    correoP: "",
    nota: i?.nota ?? "",
    observaciones: i?.observaciones ?? "",
    documentos: i?.documentos ?? [],
    fotos: i?.fotos ?? [],
    asesor: i?.asesor ?? "",
  }
}
type Datos = ReturnType<typeof valores>

export function InmuebleNuevo() {
  const { usuario: yo, puede } = useSesion()
  if (!permisosInmuebles(yo, puede).crear)
    return <SinPermiso seccion="Nuevo inmueble" />
  return <Formulario />
}

export function InmuebleModificar() {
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

function Formulario({ existente }: { existente?: Inmueble }) {
  const router = useRouter()
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosInmuebles(yo, puede)
  const equipo = usuarios.useValor()
  const listaOfertas = ofertas.useValor()
  const [d, setD] = useState<Datos>(() => valores(existente))
  const [declaro, setDeclaro] = useState(false)
  const [paso, setPaso] = useState(0)
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState("")

  const poner =
    <K extends keyof Datos>(k: K) =>
    (v: Datos[K]) =>
      setD((x) => ({ ...x, [k]: v }))

  const pasos = [
    "Inmueble",
    "Precio y disponibilidad",
    existente ? "Propietario y equipo" : "Contacto y propietario",
    "Documentos y fotos",
    "Revisión",
  ]
  const lote = d.tipo === "Lote"
  const apto = d.tipo === "Apartamento"
  const habitable = apto || d.tipo === "Casa" || d.alcobas !== 3
  const conPiso = apto || d.tipo === "Local comercial" || !!existente?.piso
  const libre = d.gravamen === GRAVAMENES[0] || d.gravamen === SIN
  const arrendado = d.ocupacion === "Arrendado"
  const propio = d.propio === "Sí"
  const contacto = `${d.nombre} ${d.apellido}`.trim()
  const automatico = `${d.tipo} en ${d.barrio.trim() || "tu barrio"}`
  const titulo = d.titulo.trim() || automatico

  /* Quien ya lo lleva sigue en la lista aunque no sea asesor. */
  const elegibles = asesoresDe(equipo)
  const asesores = [
    ...elegibles,
    ...equipo.filter(
      (u) => u.id === existente?.asesor && !elegibles.includes(u)
    ),
  ]
  const yoAsesoro = asesores.find((u) => u.id === yo?.id)?.id
  const asignado = !permisos.asignar
    ? (existente?.asesor ?? yo?.id ?? "")
    : d.asesor || yoAsesoro || asesores[0]?.id || ""

  /** El inmueble tal como quedaría con lo escrito. */
  function armar(id: string): Inmueble {
    const medida = (v: string) => (lote ? undefined : numero(v) || undefined)
    const extras = [
      ...d.marcas,
      ...(conPiso && d.ascensor === "Sí" ? ["Ascensor"] : []),
      ...(!lote && d.deposito === "Sí" ? ["Cuarto útil"] : []),
    ]
    const sinIndicar = (v: string) => (v === SIN ? undefined : v)
    const persona = existente
      ? {}
      : {
          propietario: propio ? contacto : `${d.nombreP} ${d.apellidoP}`.trim(),
          propietarioDocumento: propio
            ? undefined
            : `${d.tipoDoc} ${d.documento}`,
          propietarioTelefono: propio ? d.telefono : d.telefonoP,
          propietarioCorreo: (propio ? d.correo : d.correoP) || undefined,
          contacto: propio ? undefined : `${contacto} · ${d.telefono}`,
          observaciones: d.observaciones.trim() || undefined,
        }
    return {
      disponibilidad: "Disponible",
      sitio: "Borrador",
      aPortales: false,
      portales: 0,
      propietario: "",
      visitas: 0,
      orden: Number(id.slice(3)),
      ...existente,
      ...persona,
      id,
      titulo,
      tipo: d.tipo,
      ciudad: d.ciudad as Ciudad,
      zona: d.barrio.trim(),
      direccion: d.direccion.trim(),
      precioVenta: d.enVenta ? d.venta : undefined,
      precioArriendo: d.enArriendo ? d.arriendo : undefined,
      administracion: d.administracion || undefined,
      areaTotal: numero(d.areaLote) || numero(d.areaConstruida),
      areaConstruida: medida(d.areaConstruida),
      areaPrivada: medida(d.areaPrivada),
      alcobas: !lote && habitable ? d.alcobas : undefined,
      banos: lote ? undefined : d.banos,
      garajes: lote ? undefined : d.garajes,
      estrato: Number(d.estrato),
      estado: d.estado,
      anio: medida(d.anio),
      piso: conPiso && !lote ? Number(d.piso) : undefined,
      caracteristicas: CARACTERISTICAS.filter((c) => extras.includes(c)),
      punto: d.punto,
      latitud: d.latitud.trim() ? numeroConSigno(d.latitud) : undefined,
      longitud: d.longitud.trim() ? numeroConSigno(d.longitud) : undefined,
      cercanos: d.cercanos.trim() || undefined,
      descripcion: d.descripcion.trim(),
      descripcionEn: d.descripcionEn.trim() || undefined,
      video: d.video.trim() || undefined,
      recorrido: d.recorrido.trim() || undefined,
      asesor: asignado,
      comuna: d.comuna.trim() || undefined,
      conjunto: d.conjunto.trim() || undefined,
      numero: d.numero.trim() || undefined,
      vista: sinIndicar(d.vista),
      gravamen: sinIndicar(d.gravamen),
      entidad: libre ? undefined : d.entidad.trim() || undefined,
      deuda: libre ? undefined : d.deuda || undefined,
      ocupacion: sinIndicar(d.ocupacion),
      entrega: d.entrega || undefined,
      canonActual: arrendado ? d.canon || undefined : undefined,
      documentos: d.documentos,
      nota: d.nota.trim() || undefined,
      fotos: d.fotos,
    }
  }

  /* Al editar no se exigen datos que los inmuebles anteriores no tienen. */
  function validar(p: number): string {
    if (p === 0) {
      if (d.barrio.trim().length < 2) return "Escribe el barrio."
      if (!existente && apto && d.conjunto.trim().length < 2)
        return "Escribe el nombre del conjunto o edificio."
      if (d.direccion.trim().length < 5) return "Escribe la dirección."
      if (!existente && !d.numero.trim())
        return "Escribe el número del inmueble."
      for (const v of [d.latitud, d.longitud])
        if (v.trim() && Number.isNaN(numeroConSigno(v)))
          return "Revisa la latitud y la longitud."
      for (const v of [d.video, d.recorrido])
        if (v.trim() && !/^https?:\/\/[^\s.]+\.\S+$/i.test(v.trim()))
          return "Pega los enlaces completos, empezando por https://"
      if (lote)
        return numero(d.areaLote) ? "" : "Escribe el área del lote en m²."
      if (!numero(d.areaConstruida)) return "Escribe el área construida en m²."
      const hoy = new Date().getFullYear()
      if (
        (!existente || d.anio) &&
        !(numero(d.anio) >= 1800 && numero(d.anio) <= hoy + 5)
      )
        return "Revisa el año de construcción."
      if (!existente && habitable && d.alcobas < 1)
        return "Indica cuántas habitaciones tiene."
      if (!existente && d.banos < 1) return "Indica cuántos baños tiene."
    }
    if (p === 1) {
      if (!d.enVenta && !d.enArriendo)
        return "Marca en venta, en arriendo o las dos."
      if (d.enVenta && !d.venta) return "Escribe el precio de venta."
      if (d.enArriendo && !d.arriendo) return "Escribe el canon mensual."
    }
    if (p === 2 && !existente) {
      if (d.nombre.trim().length < 2) return "Escribe el nombre de contacto."
      if (d.apellido.trim().length < 2)
        return "Escribe el apellido de contacto."
      if (digitos(d.telefono).length < 7) return "Escribe el teléfono."
      if (!propio) {
        if (d.nombreP.trim().length < 2)
          return "Escribe el nombre del propietario."
        if (d.apellidoP.trim().length < 2)
          return "Escribe el apellido del propietario."
        if (digitos(d.documento).length < 5)
          return "Escribe el número de documento del propietario."
        if (digitos(d.telefonoP).length < 7)
          return "Escribe el teléfono del propietario."
      }
    }
    if (!existente) {
      if (p === 3 && !propio && !d.documentos.includes(PODER))
        return "Sube el poder firmado por el propietario."
      if (p === 4 && !declaro)
        return "Marca la confirmación para crear el inmueble."
    }
    return ""
  }

  function guardar() {
    const id = existente?.id ?? siguienteCodigo(inmuebles.leer())
    const ficha = armar(id)
    if (existente && !motivo.trim() && cambiosDeFicha(existente, ficha).length)
      return setError("Escribe por qué haces el cambio.")
    if (!guardarInmueble(ficha, motivo))
      return setError(
        "No pudimos guardar: el navegador no tiene espacio. Quita alguna foto."
      )
    dejarAviso(
      existente
        ? "Guardamos los cambios del inmueble."
        : "Creamos el inmueble como Borrador. Se publica solo cuando tenga lo que falta."
    )
    router.push(`/inmuebles/ficha?id=${id}`)
  }

  /* Al editar: revisa todas las secciones y lleva a la que falte. */
  function guardarCambios() {
    for (const p of [0, 1]) {
      const e = validar(p)
      if (!e) continue
      setPaso(p)
      return setError(e)
    }
    guardar()
  }

  function ir(p: number) {
    setError("")
    setPaso(p)
  }

  const previsto = segunProceso(armar(existente?.id ?? "SR-0000"), listaOfertas)
  const faltan = requisitos(previsto).filter((r) => !r.listo)
  const documentos = DOCUMENTOS.map((nombre, n) => [nombre, AYUDAS[n]] as const)
  const conActual = (lista: readonly string[], actual: string) =>
    lista.includes(actual) ? lista : [...lista, actual]

  return (
    <Asistente
      titulo={existente ? "Editar inmueble" : "Nuevo inmueble"}
      volver="/inmuebles"
      pasos={pasos}
      paso={paso}
      error={error}
      accion={existente ? "Guardar cambios" : "Crear inmueble"}
      editando={!!existente && guardarCambios}
      onPaso={ir}
      onContinuar={() => {
        const e = validar(paso)
        setError(e)
        if (e) return
        if (paso < pasos.length - 1) setPaso(paso + 1)
        else if (existente) guardarCambios()
        else guardar()
      }}
      lateral={
        <>
          {existente && (
            <CampoMotivo
              id="motivo-ficha"
              value={motivo}
              onChange={(v) => {
                setMotivo(v)
                setError("")
              }}
            />
          )}
          <Nota titulo="Se publica según el proceso">
            {existente
              ? "La disponibilidad y la publicación se actualizan solas."
              : "El inmueble queda en Borrador hasta que tenga fotos y ubicación."}
          </Nota>
          <VistaPrevia
            titulo={titulo}
            detalle={d.ciudad}
            foto={d.fotos[0]}
            insignia={previsto.sitio}
          />
          <Card className="gap-3 p-6">
            <h3 className="text-[19px]">Publicación</h3>
            <dl className="flex flex-col text-sm">
              {[
                ["Disponibilidad", previsto.disponibilidad],
                ["Etiqueta", previsto.etiqueta ?? "Ninguna"],
                ["Portales", previsto.aPortales ? "Sí" : "No"],
              ].map(([dato, valor]) => (
                <div
                  key={dato}
                  className="flex justify-between gap-4 border-b border-border py-2 last:border-0"
                >
                  <dt className="text-muted-foreground">{dato}</dt>
                  <dd className="text-right font-semibold">{valor}</dd>
                </div>
              ))}
            </dl>
            {faltan.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Para publicarse falta:{" "}
                {faltan.map((r) => r.nombre.toLowerCase()).join(", ")}.
              </p>
            )}
          </Card>
        </>
      }
    >
      {paso === 0 && (
        <>
          <Bloque
            titulo="Información del inmueble"
            nota="Con estos datos las personas encuentran el inmueble."
          >
            <div className="flex flex-col gap-2.5">
              <b>Tipo de inmueble</b>
              <div
                role="radiogroup"
                aria-label="Tipo de inmueble"
                className="grid gap-3 sm:grid-cols-4"
              >
                {conActual(TIPOS, d.tipo).map((tipo) => (
                  <button
                    key={tipo}
                    type="button"
                    role="radio"
                    aria-checked={d.tipo === tipo}
                    onClick={() => poner("tipo")(tipo)}
                    className={cn(
                      "cursor-pointer rounded-xl border border-border bg-background px-3 py-4 font-semibold hover:border-primary",
                      d.tipo === tipo &&
                        "border-primary bg-muted shadow-[inset_0_0_0_1px_var(--primary)]"
                    )}
                  >
                    {tipo}
                  </button>
                ))}
              </div>
            </div>
            <Segmentado
              label="Estado"
              value={d.estado}
              opciones={conActual(ESTADOS_FISICOS.slice(0, 2), d.estado)}
              onChange={poner("estado")}
            />
            <div className={rejilla}>
              <Lista
                id="ciudad"
                label="Ciudad"
                value={d.ciudad}
                opciones={CIUDADES}
                onChange={poner("ciudad")}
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
                id="conjunto"
                label={
                  apto
                    ? "Nombre del conjunto"
                    : "Nombre del conjunto (opcional)"
                }
                value={d.conjunto}
                onChange={poner("conjunto")}
              />
              <Texto
                id="numero"
                label="Número del inmueble"
                placeholder="Por ejemplo, 804"
                value={d.numero}
                onChange={poner("numero")}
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
                opciones={["1", "2", "3", "4", "5", "6"]}
                onChange={poner("estrato")}
              />
              {conPiso && !lote && (
                <>
                  <Lista
                    id="piso"
                    label="Piso"
                    value={d.piso}
                    opciones={conActual(
                      Array.from({ length: 40 }, (_, n) => String(n + 1)),
                      d.piso
                    )}
                    onChange={poner("piso")}
                  />
                  <Segmentado
                    label="Ascensor"
                    value={d.ascensor}
                    opciones={SI_NO}
                    onChange={poner("ascensor")}
                  />
                </>
              )}
              <Lista
                id="vista"
                label="Vista (opcional)"
                value={d.vista}
                opciones={[SIN, ...VISTAS]}
                onChange={poner("vista")}
              />
              {!lote && (
                <>
                  <Texto
                    id="areaPrivada"
                    label="Área privada (m²) (opcional)"
                    inputMode="decimal"
                    value={d.areaPrivada}
                    onChange={(v) => poner("areaPrivada")(numerico(v))}
                  />
                  <Texto
                    id="areaConstruida"
                    label="Área construida (m²)"
                    inputMode="decimal"
                    value={d.areaConstruida}
                    onChange={(v) => poner("areaConstruida")(numerico(v))}
                  />
                </>
              )}
              <Texto
                id="areaLote"
                label={
                  lote ? "Área del lote (m²)" : "Área del lote (m²) (opcional)"
                }
                inputMode="decimal"
                value={d.areaLote}
                onChange={(v) => poner("areaLote")(numerico(v))}
              />
              {!lote && (
                <>
                  {habitable && (
                    <Contador
                      label="Habitaciones"
                      value={d.alcobas}
                      onChange={poner("alcobas")}
                    />
                  )}
                  <Contador
                    label="Baños"
                    value={d.banos}
                    onChange={poner("banos")}
                  />
                  <Contador
                    label="Parqueaderos"
                    value={d.garajes}
                    onChange={poner("garajes")}
                  />
                  <Segmentado
                    label="Depósito"
                    value={d.deposito}
                    opciones={SI_NO}
                    onChange={poner("deposito")}
                  />
                  <Texto
                    id="anio"
                    label="Año de construcción"
                    inputMode="numeric"
                    maxLength={4}
                    value={d.anio}
                    onChange={(v) => poner("anio")(digitos(v))}
                  />
                </>
              )}
            </div>
            <Casillas
              titulo="Zona social y características (opcional)"
              opciones={CARACTERISTICAS.filter((c) => !APARTE.includes(c))}
              marcadas={d.marcas}
              onChange={poner("marcas")}
            />
          </Bloque>

          <Bloque
            titulo="Ubicación en el mapa"
            nota="Mueve el marcador al punto exacto. Es necesaria para publicar."
          >
            <MapaSede
              punto={d.punto}
              onChange={poner("punto")}
              guia={{
                puesto: d.direccion.trim() || "Arrastra el marcador",
                vacio: "Pulsa el mapa donde queda el inmueble",
              }}
            />
            <div className={rejilla}>
              <Texto
                id="latitud"
                label="Latitud (opcional)"
                value={d.latitud}
                onChange={poner("latitud")}
              />
              <Texto
                id="longitud"
                label="Longitud (opcional)"
                value={d.longitud}
                onChange={poner("longitud")}
              />
            </div>
            <Parrafo
              id="cercanos"
              label="Sitios cercanos (opcional)"
              value={d.cercanos}
              onChange={poner("cercanos")}
              ayuda="Uno por línea."
            />
          </Bloque>

          <Bloque titulo="Para la publicación">
            <Texto
              id="titulo"
              label="Título (opcional)"
              placeholder={automatico}
              value={d.titulo}
              onChange={poner("titulo")}
              ayuda="Si lo dejas vacío se arma con el tipo y el barrio."
            />
            <Parrafo
              id="descripcion"
              label="Descripción (opcional)"
              value={d.descripcion}
              onChange={poner("descripcion")}
            />
            <Parrafo
              id="descripcionEn"
              label="Descripción en inglés (opcional)"
              value={d.descripcionEn}
              onChange={poner("descripcionEn")}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Texto
                id="video"
                label="Enlace del video (opcional)"
                type="url"
                placeholder="https://"
                value={d.video}
                onChange={poner("video")}
              />
              <Texto
                id="recorrido"
                label="Recorrido 360 (opcional)"
                type="url"
                placeholder="https://"
                value={d.recorrido}
                onChange={poner("recorrido")}
              />
            </div>
          </Bloque>
        </>
      )}

      {paso === 1 && (
        <Bloque titulo="Información financiera y disponibilidad">
          <div className="flex flex-wrap gap-6">
            <Casilla
              label="En venta"
              checked={d.enVenta}
              onChange={poner("enVenta")}
            />
            <Casilla
              label="En arriendo"
              checked={d.enArriendo}
              onChange={poner("enArriendo")}
            />
          </div>
          <div className={rejilla}>
            {d.enVenta && (
              <Dinero
                id="venta"
                label="Precio de venta"
                value={d.venta}
                onChange={poner("venta")}
              />
            )}
            {d.enArriendo && (
              <Dinero
                id="arriendo"
                label="Canon mensual"
                value={d.arriendo}
                onChange={poner("arriendo")}
              />
            )}
            <Dinero
              id="administracion"
              label="Administración mensual"
              value={d.administracion}
              onChange={poner("administracion")}
              ayuda="Si no aplica, déjalo vacío."
            />
            <Lista
              id="gravamen"
              label="Libre de deuda, hipoteca o leasing"
              value={d.gravamen}
              opciones={conActual(GRAVAMENES, d.gravamen)}
              onChange={poner("gravamen")}
            />
            {d.enVenta && (
              <>
                <Calculado
                  label="Gastos notariales, 0,27 %"
                  valor={d.venta ? pesos(Math.round(d.venta * 0.0027)) : "—"}
                  ayuda="La mitad del total; la otra la paga el comprador."
                />
                <Calculado
                  label="Retención en la fuente, 1 %"
                  valor={d.venta ? pesos(Math.round(d.venta * 0.01)) : "—"}
                  ayuda="La paga el vendedor."
                />
              </>
            )}
            {!libre && (
              <>
                <Texto
                  id="entidad"
                  label="Entidad financiera (opcional)"
                  value={d.entidad}
                  onChange={poner("entidad")}
                />
                <Dinero
                  id="deuda"
                  label="Valor de la deuda (opcional)"
                  value={d.deuda}
                  onChange={poner("deuda")}
                />
              </>
            )}
            <Lista
              id="ocupacion"
              label="¿Cómo está el inmueble?"
              value={d.ocupacion}
              opciones={conActual(OCUPACIONES, d.ocupacion)}
              onChange={poner("ocupacion")}
            />
            <Texto
              id="entrega"
              label="Fecha de entrega (opcional)"
              type="date"
              value={d.entrega}
              onChange={poner("entrega")}
            />
            {arrendado && (
              <Dinero
                id="canon"
                label="Canon de arrendamiento actual (opcional)"
                value={d.canon}
                onChange={poner("canon")}
                ayuda="Sin incluir la administración."
              />
            )}
          </div>
        </Bloque>
      )}

      {paso === 2 && (
        <>
          {existente ? (
            /* El propietario no se cambia desde el panel. */
            <Bloque titulo="Propietario">
              <b>{existente.propietario}</b>
              <DatosPropietario i={existente} />
              {existente.observaciones && (
                <div className="flex flex-col gap-1 text-sm">
                  <b>Observaciones del cliente</b>
                  <p className="whitespace-pre-line">
                    {existente.observaciones}
                  </p>
                </div>
              )}
            </Bloque>
          ) : (
            <Bloque
              titulo="Contacto y propietario"
              nota="Con estos datos se contacta durante la revisión."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Texto
                  id="nombre"
                  label="Nombre"
                  value={d.nombre}
                  onChange={poner("nombre")}
                />
                <Texto
                  id="apellido"
                  label="Apellido"
                  value={d.apellido}
                  onChange={poner("apellido")}
                />
                <Texto
                  id="correo"
                  label="Correo electrónico (opcional)"
                  type="email"
                  value={d.correo}
                  onChange={poner("correo")}
                />
                <Texto
                  id="telefono"
                  label="Teléfono"
                  type="tel"
                  value={d.telefono}
                  onChange={poner("telefono")}
                />
              </div>
              <Segmentado
                label="¿El inmueble está a nombre de esta persona?"
                value={d.propio}
                opciones={SI_NO}
                onChange={poner("propio")}
              />
              {!propio && (
                <>
                  <Nota titulo="Se necesitan los datos del propietario y un poder">
                    El poder se sube en el paso de documentos.
                  </Nota>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Texto
                      id="nombreP"
                      label="Nombre del propietario"
                      value={d.nombreP}
                      onChange={poner("nombreP")}
                    />
                    <Texto
                      id="apellidoP"
                      label="Apellido del propietario"
                      value={d.apellidoP}
                      onChange={poner("apellidoP")}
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
                      id="telefonoP"
                      label="Teléfono del propietario"
                      type="tel"
                      value={d.telefonoP}
                      onChange={poner("telefonoP")}
                    />
                    <Texto
                      id="correoP"
                      label="Correo del propietario (opcional)"
                      type="email"
                      value={d.correoP}
                      onChange={poner("correoP")}
                    />
                  </div>
                </>
              )}
              <Parrafo
                id="observaciones"
                label="Observaciones (opcional)"
                value={d.observaciones}
                onChange={poner("observaciones")}
              />
            </Bloque>
          )}
          <Bloque titulo="Equipo">
            {permisos.asignar && (
              <div className="grid gap-4 sm:grid-cols-2">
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
            )}
            <Parrafo
              id="nota"
              label="Nota interna (opcional)"
              value={d.nota}
              onChange={poner("nota")}
              ayuda="Solo la ve el equipo."
            />
          </Bloque>
        </>
      )}

      {paso === 3 && (
        <Bloque
          titulo="Documentos y fotografías"
          nota="Los documentos sirven para comprobar que se puede vender. Las fotografías son opcionales."
        >
          <Documentos
            lista={
              propio
                ? documentos
                : [...documentos, [PODER, "Obligatorio · PDF o foto"] as const]
            }
            subidos={d.documentos}
            onSubir={(n) =>
              poner("documentos")([...new Set([...d.documentos, n])])
            }
          />
          <SubirFotos fotos={d.fotos} onChange={poner("fotos")} />
          {existente && (
            <Link
              href={`/inmuebles/fotos?id=${existente.id}`}
              className={buttonVariants({
                variant: "outline",
                className: "self-start",
              })}
            >
              Ordenar y revisar fotos
            </Link>
          )}
        </Bloque>
      )}

      {paso === 4 && (
        <Bloque
          titulo="Revisión"
          nota="Mira que todo esté bien antes de guardar."
        >
          <Resumen
            titulo="Inmueble"
            paso={0}
            onEditar={ir}
            datos={[
              ["Tipo", `${d.tipo} · ${d.estado}`],
              ["Ciudad", d.ciudad],
              ["Barrio", d.barrio],
              ["Conjunto", d.conjunto],
              ["Dirección", `${d.direccion} ${d.numero}`],
              ["Estrato", d.estrato],
              ["Área", `${d.areaConstruida || d.areaLote} m²`],
              ["Habitaciones", lote ? "—" : String(d.alcobas)],
              ["Baños", lote ? "—" : String(d.banos)],
            ]}
          />
          <Resumen
            titulo="Precio y disponibilidad"
            paso={1}
            onEditar={ir}
            datos={[
              ["Precio de venta", d.enVenta ? pesos(d.venta) : "—"],
              ["Canon mensual", d.enArriendo ? pesos(d.arriendo) : "—"],
              ["Administración", pesos(d.administracion)],
              ["Situación", d.gravamen],
              ["Ocupación", d.ocupacion],
            ]}
          />
          <Resumen
            titulo={pasos[2]}
            paso={2}
            onEditar={ir}
            datos={[
              ["Propietario", armar("SR-0000").propietario],
              ...(existente
                ? []
                : [
                    ["Contacto", contacto] as [string, string],
                    ["Teléfono", d.telefono] as [string, string],
                  ]),
              [
                "Asesoría",
                equipo
                  .filter((u) => u.id === asignado)
                  .map(nombreCompleto)[0] ?? "",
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
          {!existente && (
            <Casilla
              label="Confirmo que la información es la que entregó el propietario o quien tiene su poder."
              checked={declaro}
              onChange={setDeclaro}
            />
          )}
        </Bloque>
      )}
    </Asistente>
  )
}

function numeroConSigno(s: string) {
  return Number(s.trim().replace(",", "."))
}
