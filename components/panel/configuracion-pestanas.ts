/* Las pestañas de Configuración y con qué permiso se cambia cada una. */
export const VER = "ver-la-configuracion"
export const CAMBIAR = "cambiar-la-configuracion"

export const PESTANAS: { id: string; label: string; permisos: string[] }[] = [
  { id: "empresa", label: "Empresa", permisos: [CAMBIAR] },
  { id: "zonas", label: "Zonas", permisos: [CAMBIAR] },
  { id: "avisos", label: "Avisos", permisos: [CAMBIAR] },
  {
    id: "horarios",
    label: "Horarios",
    permisos: ["cambiar-los-horarios-de-visitas"],
  },
  {
    id: "portales",
    label: "Portales",
    permisos: [
      "conectar-y-configurar-portales",
      "relacionar-barrios-con-los-portales",
    ],
  },
  {
    id: "validacion",
    label: "Validación",
    permisos: ["cambiar-la-revision-con-ia"],
  },
  {
    id: "contrato",
    label: "Contrato",
    permisos: ["modificar-cualquier-publicacion"],
  },
  { id: "comisiones", label: "Comisiones", permisos: [CAMBIAR] },
  { id: "gastos", label: "Gastos", permisos: [CAMBIAR] },
  { id: "plazos", label: "Plazos", permisos: [CAMBIAR] },
  { id: "documentos", label: "Documentos", permisos: [CAMBIAR] },
]

export const rutaDe = (id: string) =>
  id === "empresa" ? "/configuracion" : `/configuracion/${id}`

type Puede = (permiso: string) => boolean

/** Quien puede cambiar una pestaña también la ve. */
export const visibles = (puede: Puede) =>
  PESTANAS.filter((p) => puede(VER) || puede(CAMBIAR) || p.permisos.some(puede))
