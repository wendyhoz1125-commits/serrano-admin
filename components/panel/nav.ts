import {
  Bell,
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
  /** Submódulos: el principal solo abre y cierra la lista. */
  sub?: { label: string; href: string }[]
}

export const principales: Item[] = [
  { label: "Inicio", href: "/", icon: House },
  {
    label: "Inventario",
    href: "/inmuebles",
    icon: Warehouse,
    sub: [
      { label: "Usados", href: "/inmuebles" },
      { label: "Proyectos", href: "/proyectos" },
    ],
  },
  {
    label: "Publicaciones y ofertas",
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
