/* Equipo de ejemplo (los mismos datos de las láminas de Claude Design). */
import { crearAlmacen } from "@/lib/almacen"

export const ESTADOS = ["Activo", "Invitado", "Inactivo"] as const
export type EstadoUsuario = (typeof ESTADOS)[number]

export type Usuario = {
  id: string
  nombre: string
  apellidos: string
  correo: string
  movil: string
  fijo?: string
  direccion?: string
  /** Imagen reducida en base64 (solo demostración). */
  foto?: string
  tipos: string[]
  sede: string
  estado: EstadoUsuario
  ultimoIngreso: string
  /** El móvil tiene WhatsApp. */
  whatsapp: boolean
  /** Solo si usa para WhatsApp un número distinto del móvil. */
  numeroWhatsapp?: string
  avisos: { correo: boolean; whatsapp: boolean; sms: boolean }
}

const base = {
  whatsapp: true,
  avisos: { correo: true, whatsapp: false, sms: false },
}

function persona(
  id: string,
  nombre: string,
  apellidos: string,
  usuario: string,
  fin: string,
  tipo: string,
  sede: string,
  estado: EstadoUsuario,
  ultimoIngreso: string
): Usuario {
  return {
    ...base,
    id,
    nombre,
    apellidos,
    correo: `${usuario}@serrano-inmobiliaria.com`,
    movil: `+57 300 555 ${fin}`,
    tipos: [tipo],
    sede,
    estado,
    ultimoIngreso,
  }
}

/* Pruebas: el acceso de demostración acepta cualquier contraseña de 8 o más
   caracteres; en las pruebas se usa «prueba-1234». No es una clave real. */
const iniciales: Usuario[] = [
  persona(
    "lm",
    "Laura",
    "Méndez",
    "laura.mendez",
    "0101",
    "Administrador",
    "Sede principal",
    "Activo",
    "Hoy, 8:12 a. m."
  ),
  persona(
    "cm",
    "Carlos",
    "Mejía",
    "carlos.mejia",
    "0102",
    "Director",
    "Sede principal",
    "Activo",
    "Ayer, 5:40 p. m."
  ),
  persona(
    "dr",
    "Daniel",
    "Ruiz",
    "daniel.ruiz",
    "0103",
    "Asesor",
    "Sede principal",
    "Activo",
    "Hoy, 9:30 a. m."
  ),
  persona(
    "pr",
    "Paula",
    "Rey",
    "paula.rey",
    "0104",
    "Asesor",
    "Floridablanca",
    "Activo",
    "Hoy, 7:55 a. m."
  ),
  persona(
    "sp",
    "Sandra",
    "Peña",
    "sandra.pena",
    "0105",
    "Comunicador",
    "Sede principal",
    "Activo",
    "Hace 3 días"
  ),
  persona(
    "ic",
    "Iván",
    "Cruz",
    "ivan.cruz",
    "0106",
    "Fotógrafo",
    "Sede principal",
    "Invitado",
    "Aún no ha entrado"
  ),
  persona(
    "ms",
    "Marcela",
    "Soto",
    "marcela.soto",
    "0107",
    "Captador",
    "Floridablanca",
    "Inactivo",
    "Hace 2 meses"
  ),
]

export const usuarios = crearAlmacen<Usuario[]>(
  "serrano-admin:usuarios",
  iniciales
)

export const nombreCompleto = (u: Usuario) =>
  `${u.nombre} ${u.apellidos}`.trim()

export const inicialesDe = (u: Usuario) =>
  `${u.nombre.charAt(0)}${u.apellidos.charAt(0)}`.toUpperCase()

export function guardarUsuario(u: Usuario) {
  const lista = usuarios.leer()
  usuarios.guardar(
    lista.some((x) => x.id === u.id)
      ? lista.map((x) => (x.id === u.id ? u : x))
      : [...lista, u]
  )
}

export function borrarUsuario(id: string) {
  usuarios.guardar(usuarios.leer().filter((u) => u.id !== id))
}
