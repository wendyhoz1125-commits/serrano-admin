/* Oficinas de la inmobiliaria (datos de ejemplo de las láminas). */
import { crearAlmacen } from "@/lib/almacen"
import { usuarios } from "@/lib/usuarios"

export const CIUDADES = [
  "Bucaramanga",
  "Floridablanca",
  "Girón",
  "Piedecuesta",
] as const

export type Sede = {
  id: string
  nombre: string
  ciudad: string
  direccion: string
  telefono: string
  /** Id de la persona que coordina. */
  coordinacion?: string
  activa: boolean
  /** Posición del pin en el mapa de ejemplo, en porcentaje. */
  punto?: { x: number; y: number }
}

const iniciales: Sede[] = [
  {
    id: "principal",
    nombre: "Sede principal",
    ciudad: "Bucaramanga",
    direccion: "Carrera 29 #45-45",
    telefono: "+57 322 202 3280",
    coordinacion: "cm",
    activa: true,
  },
  {
    id: "floridablanca",
    nombre: "Floridablanca",
    ciudad: "Floridablanca",
    direccion: "Calle 5 #8-20",
    telefono: "+57 300 555 0201",
    coordinacion: "pr",
    activa: true,
  },
  {
    id: "giron",
    nombre: "Girón",
    ciudad: "Girón",
    direccion: "Carrera 25 #30-12",
    telefono: "+57 300 555 0202",
    activa: false,
  },
]

export const sedes = crearAlmacen<Sede[]>("serrano-admin:sedes", iniciales)

/** «Sede principal · Bucaramanga»; solo el nombre si coincide con la ciudad. */
export const sedeConCiudad = (s: Sede) =>
  s.nombre === s.ciudad ? s.nombre : `${s.nombre} · ${s.ciudad}`

/** Guarda la sede; si cambió de nombre, sus usuarios pasan al nombre nuevo. */
export function guardarSede(sede: Sede) {
  const lista = sedes.leer()
  const antes = lista.find((s) => s.id === sede.id)
  sedes.guardar(
    antes ? lista.map((s) => (s.id === sede.id ? sede : s)) : [...lista, sede]
  )
  if (antes && antes.nombre !== sede.nombre)
    usuarios.guardar(
      usuarios
        .leer()
        .map((u) => (u.sede === antes.nombre ? { ...u, sede: sede.nombre } : u))
    )
}
