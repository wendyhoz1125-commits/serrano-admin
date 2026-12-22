/* Contenido del sitio web: lo publicado y los borradores de cada página. */
import { crearAlmacen } from "@/lib/almacen"
import { anotarAjuste } from "@/lib/historial-ajustes"
import { nombreDeSesion } from "@/lib/session"
import {
  DESTINOS,
  esTexto,
  type Campo,
  type Pagina,
  type Texto,
} from "@/lib/sitio-paginas"

/** Dónde está el sitio público. Al publicar el panel se pone su dirección real. */
export const SITIO = process.env.NEXT_PUBLIC_SITIO ?? "http://localhost:3000"

export type Traduccion = { es: string; en: string }

/** Lo que cambia de una página frente a lo que trae el sitio. */
export type Contenido = {
  /** Por clave: textos en español, destinos, fotos y textos alternativos. */
  valores: Record<string, string>
  orden?: string[]
  ocultas?: string[]
}
type Estado = {
  quien: string
  fecha: string
  /** Los textos publicados no van aquí, sino en `textosSitio`. */
  publicado: Contenido
  borrador?: Contenido
}

export const SIN_ESPACIO = "No pudimos guardar: el navegador no tiene espacio."

/** Solo lo editado; lo demás sale del catálogo. */
export const textosSitio = crearAlmacen<Record<string, Traduccion>>(
  "serrano-admin:sitio-textos",
  {}
)

const muestra = (quien: string, dias: number): Estado => ({
  quien,
  fecha: new Date(Date.now() - dias * 86_400_000).toISOString(),
  publicado: { valores: {} },
})

export const paginasSitio = crearAlmacen<Record<string, Estado>>(
  "serrano-admin:sitio-paginas",
  {
    inicio: muestra("Laura Méndez", 0),
    ventas: muestra("Sandra Peña", 5),
    proyectos: muestra("Sandra Peña", 5),
    financiacion: muestra("Laura Méndez", 14),
    proteccion: muestra("Laura Méndez", 14),
    ayuda: muestra("Carlos Mejía", 30),
    "politica-de-datos": muestra("Laura Méndez", 90),
    "terminos-de-uso": muestra("Laura Méndez", 90),
  }
)

export function permisosSitio(puede: (permiso: string) => boolean) {
  const editar = puede("editar-las-paginas-del-sitio")
  const publicar = puede("publicar-los-cambios-del-sitio")
  const textos = puede("editar-los-textos-y-sus-traducciones")
  return { editar, publicar, textos, paginas: editar || publicar }
}

type Textos = Record<string, Traduccion>

export const traduccionDe = (t: Campo, textos: Textos): Traduccion =>
  textos[t.clave] ?? { es: t.valor, en: t.en }

export const sinTraducir = (t: Texto, textos: Textos) =>
  !traduccionDe(t, textos).en.trim()

export function editado(t: Texto, textos: Textos) {
  const x = traduccionDe(t, textos)
  return x.es !== t.valor || x.en !== t.en
}

/** Lo que hoy muestra el sitio, completo. */
export function publicadoDe(
  pagina: Pagina,
  estado: Estado,
  textos: Textos
): Required<Contenido> {
  const { valores, orden, ocultas } = estado.publicado
  return {
    valores: Object.fromEntries(
      pagina.secciones
        .flatMap((s) => s.campos)
        .map((c) => [
          c.clave,
          esTexto(c)
            ? traduccionDe(c, textos).es
            : (valores[c.clave] ?? c.valor),
        ])
    ),
    orden: orden ?? pagina.secciones.map((s) => s.id),
    ocultas: ocultas ?? [],
  }
}

/** Lo publicado con el borrador encima. */
export const conBorrador = (
  base: Required<Contenido>,
  borrador: Contenido = { valores: {} }
): Required<Contenido> => ({
  valores: { ...base.valores, ...borrador.valores },
  orden: borrador.orden ?? base.orden,
  ocultas: borrador.ocultas ?? base.ocultas,
})

/** Nombre corto de una foto, para leerlo en la trazabilidad. */
export const nombreFoto = (src: string) =>
  src.startsWith("data:") ? "Foto subida" : src.slice(src.lastIndexOf("/") + 1)

const legible = (c: Campo, valor: string) =>
  c.tipo === "foto"
    ? nombreFoto(valor)
    : c.tipo === "enlace"
      ? (DESTINOS.find(([id]) => id === valor)?.[1] ?? valor)
      : valor

/** Qué cambiaría en el sitio: `[campo, ahora, antes]`. */
export function cambiosDe(
  pagina: Pagina,
  base: Required<Contenido>,
  nuevo: Required<Contenido>
): [campo: string, despues: string, antes: string][] {
  const nombres = (ids: string[]) =>
    ids
      .map((id) => pagina.secciones.find((s) => s.id === id)?.nombre ?? id)
      .join(", ")
  const cambios = pagina.secciones.flatMap((s) =>
    s.campos
      .filter((c) => base.valores[c.clave] !== nuevo.valores[c.clave])
      .map((c): [string, string, string] => [
        `${s.nombre} · ${c.label.replace(" (opcional)", "")}`,
        legible(c, nuevo.valores[c.clave]) || "Vacío",
        legible(c, base.valores[c.clave]) || "Vacío",
      ])
  )
  if (base.orden.join() !== nuevo.orden.join())
    cambios.push([
      "Orden de las secciones",
      nombres(nuevo.orden),
      nombres(base.orden),
    ])
  if ([...base.ocultas].sort().join() !== [...nuevo.ocultas].sort().join())
    cambios.push([
      "Secciones ocultas",
      nombres(nuevo.ocultas) || "Ninguna",
      nombres(base.ocultas) || "Ninguna",
    ])
  return cambios
}

/** Por qué no se puede publicar todavía. */
export function faltaPara(pagina: Pagina, nuevo: Required<Contenido>) {
  const vacio = pagina.secciones
    .flatMap((s) => s.campos.map((c) => ({ s, c })))
    .find(({ c }) => c.tipo !== "alt" && !nuevo.valores[c.clave].trim())
  if (vacio)
    return `Escribe «${vacio.c.label}» en la sección ${vacio.s.nombre}.`
  if (nuevo.ocultas.length >= pagina.secciones.length)
    return "Deja visible al menos una sección."
}

const conEstado = (id: string, cambio: Partial<Estado>) => {
  const todas = paginasSitio.leer()
  return paginasSitio.guardar({ ...todas, [id]: { ...todas[id], ...cambio } })
}

/** Guarda el borrador, o lo quita si no hay ninguno. */
export const guardarBorrador = (id: string, borrador?: Contenido) =>
  conEstado(id, { borrador })

export function publicarPagina(
  pagina: Pagina,
  nuevo: Required<Contenido>,
  motivo: string
) {
  const textos = textosSitio.leer()
  const base = publicadoDe(pagina, paginasSitio.leer()[pagina.id], textos)
  const cambios = cambiosDe(pagina, base, nuevo)
  const nuevosTextos = { ...textos }
  const valores: Record<string, string> = {}
  for (const c of pagina.secciones.flatMap((s) => s.campos)) {
    const valor = nuevo.valores[c.clave].trim()
    if (!esTexto(c)) {
      if (valor !== c.valor) valores[c.clave] = valor
    } else if (valor !== base.valores[c.clave])
      nuevosTextos[c.clave] = { ...traduccionDe(c, textos), es: valor }
  }
  const quien = nombreDeSesion()
  /* La foto es lo único que puede no caber: se guarda de primero. */
  return (
    conEstado(pagina.id, {
      quien,
      fecha: new Date().toISOString(),
      publicado: { valores, orden: nuevo.orden, ocultas: nuevo.ocultas },
      borrador: undefined,
    }) &&
    textosSitio.guardar(nuevosTextos) &&
    anotarAjuste(
      "sitio",
      quien,
      `Publicó cambios en ${pagina.nombre}`,
      cambios,
      motivo
    )
  )
}

/** Publica uno o varios textos en sus dos idiomas. */
export function guardarTextos(
  accion: string,
  nuevos: { texto: Texto; ahora: Traduccion }[],
  motivo = ""
) {
  const textos = textosSitio.leer()
  const cambios = nuevos.flatMap(({ texto, ahora }) => {
    const antes = traduccionDe(texto, textos)
    return (
      [
        ["español", ahora.es, antes.es],
        ["inglés", ahora.en, antes.en],
      ] as const
    )
      .filter(([, nuevo, viejo]) => nuevo !== viejo)
      .map(([idioma, nuevo, viejo]): [string, string, string] => [
        `${texto.donde} · ${texto.label}, ${idioma}`,
        nuevo || "Sin traducir",
        viejo,
      ])
  })
  return (
    textosSitio.guardar({
      ...textos,
      ...Object.fromEntries(nuevos.map((n) => [n.texto.clave, n.ahora])),
    }) && anotarAjuste("sitio", nombreDeSesion(), accion, cambios, motivo)
  )
}
