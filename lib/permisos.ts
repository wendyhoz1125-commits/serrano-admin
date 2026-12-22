/* Tipos de usuario y lo que cada uno puede hacer.
   Permisos iniciales: «Asesor» viene del diseño; Director, Captador y Fotógrafo
   los confirmó Serrano el 22 de diciembre de 2026. */
import { crearAlmacen } from "@/lib/almacen"
import { GRUPOS, PAREJAS, PERMISOS_ASESOR } from "@/lib/permisos-datos"
import type { Usuario } from "@/lib/usuarios"

export type TipoUsuario = {
  nombre: string
  permisos: string[]
}

export const ADMINISTRADOR = "Administrador"

const todos = GRUPOS.flatMap((g) => g.permisos.map(([id]) => id))
const propios = new Set(PAREJAS.map(([, propio]) => propio))
/** Todo, sin los permisos «solo lo propio» que ya quedan incluidos en «cualquiera». */
const completos = todos.filter((id) => !propios.has(id))

const delGrupo = (grupo: string) =>
  GRUPOS.find((g) => g.id === grupo)?.permisos.map(([id]) => id) ?? []

const GESTION_USUARIOS = [
  "crear-y-modificar-usuarios",
  "desactivar-o-borrar-usuarios",
  "reenviar-invitaciones",
  "crear-y-modificar-tipos-de-usuario-y-permisos",
]

const iniciales: TipoUsuario[] = [
  { nombre: ADMINISTRADOR, permisos: completos },
  {
    nombre: "Director",
    permisos: completos.filter((id) => !GESTION_USUARIOS.includes(id)),
  },
  { nombre: "Asesor", permisos: PERMISOS_ASESOR },
  {
    nombre: "Captador",
    permisos: [
      "ver-solo-sus-inmuebles",
      "crear-inmuebles-y-proyectos",
      "modificar-solo-sus-inmuebles",
      "ver-solo-sus-publicaciones",
      "modificar-solo-sus-publicaciones",
      "crear-clientes",
      "ver-solo-sus-clientes",
      "modificar-solo-sus-clientes",
      "ver-solo-sus-eventos",
      "actualizar-solo-sus-eventos",
      "ver-solo-su-asistencia",
    ],
  },
  { nombre: "Comunicador", permisos: delGrupo("sitio-web-y-portales") },
  {
    nombre: "Fotógrafo",
    permisos: [
      "ver-cualquier-inmueble",
      "ver-solo-sus-eventos",
      "actualizar-solo-sus-eventos",
      "ver-solo-su-asistencia",
    ],
  },
]

export const tipos = crearAlmacen<TipoUsuario[]>(
  "serrano-admin:tipos",
  iniciales
)

/** Marcar o desmarcar un permisos, sin dejar «cualquiera» y «solo lo propio» a la vez. */
export function alternarPermiso(
  actuales: string[],
  id: string,
  marcar: boolean
) {
  if (!marcar) return actuales.filter((x) => x !== id)
  const contrarios = PAREJAS.flatMap(([a, b]) =>
    a === id ? [b] : b === id ? [a] : []
  )
  return [...actuales.filter((x) => x !== id && !contrarios.includes(x)), id]
}

/** Los permisos de varios tipos se suman. */
export function puede(
  usuario: Usuario | null,
  lista: TipoUsuario[],
  permiso: string
) {
  if (!usuario) return false
  if (usuario.tipos.includes(ADMINISTRADOR)) return true
  return lista.some(
    (t) => usuario.tipos.includes(t.nombre) && t.permisos.includes(permiso)
  )
}
