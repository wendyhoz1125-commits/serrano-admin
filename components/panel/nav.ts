import {
  Bell,
  Building2,
  CalendarDays,
  ChartColumn,
  CircleHelp,
  FileText,
  Globe,
  House,
  Landmark,
  Lock,
  MessageCircle,
  Settings,
  Tag,
  User,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react"

export type Item = {
  label: string
  href: string
  icon: LucideIcon
  /** Pendientes que cuenta junto al nombre y cómo se leen en voz alta. */
  pendientes?: "publicaciones" | "conversaciones" | "notificaciones"
  badgeLabel?: string
}

export const principales: Item[] = [
  { label: "Inicio", href: "/", icon: House },
  { label: "Inmuebles", href: "/inmuebles", icon: Warehouse },
  { label: "Proyectos", href: "/proyectos", icon: Building2 },
  {
    label: "Publicaciones",
    href: "/publicaciones",
    icon: FileText,
    pendientes: "publicaciones",
    badgeLabel: "con excepción",
  },
  { label: "Ofertas y cierres", href: "/ofertas", icon: Tag },
  { label: "Créditos y seguros", href: "/creditos-seguros", icon: Landmark },
  { label: "Clientes", href: "/clientes", icon: Users },
  { label: "Agenda", href: "/agenda", icon: CalendarDays },
  {
    label: "Conversaciones",
    href: "/conversaciones",
    icon: MessageCircle,
    pendientes: "conversaciones",
    badgeLabel: "sin responder",
  },
  { label: "Informes", href: "/informes", icon: ChartColumn },
]

export const fijos: Item[] = [
  { label: "Usuarios", href: "/usuarios", icon: User },
  { label: "Permisos", href: "/permisos", icon: Lock },
  { label: "Sitio web", href: "/sitio-web", icon: Globe },
  { label: "Configuración", href: "/configuracion", icon: Settings },
  {
    label: "Notificaciones",
    href: "/notificaciones",
    icon: Bell,
    pendientes: "notificaciones",
    badgeLabel: "sin leer",
  },
  { label: "Ayuda", href: "/ayuda", icon: CircleHelp },
]

/** Secciones del menú que aún no están programadas. */
export const porProgramar: { slug: string; label: string }[] = [
  ...principales,
  ...fijos,
]
  .filter(
    (i) =>
      ![
        "/",
        "/inmuebles",
        "/proyectos",
        "/publicaciones",
        "/ofertas",
        "/creditos-seguros",
        "/clientes",
        "/agenda",
        "/conversaciones",
        "/informes",
        "/sitio-web",
        "/usuarios",
        "/permisos",
        "/configuracion",
        "/notificaciones",
      ].includes(i.href)
  )
  .map((i) => ({ slug: i.href.slice(1), label: i.label }))
