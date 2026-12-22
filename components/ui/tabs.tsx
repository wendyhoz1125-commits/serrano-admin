"use client"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import Link from "next/link"

import { cn } from "@/lib/utils"

/* Pestañas de línea de shadcn. `NavTabs` cuando cada pestaña es una ruta;
   `Tabs` cuando cambian el contenido en la misma pantalla. */
const lista = "flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--border)]"
const pestana =
  "inline-flex h-11 shrink-0 cursor-pointer items-center border-b-2 border-transparent px-4 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"

/* En pantallas pequeñas la pestaña actual puede quedar por fuera. */
function aLaVista(enlace: HTMLAnchorElement | null) {
  const barra = enlace?.parentElement
  if (barra) barra.scrollLeft = enlace.offsetLeft - barra.offsetLeft - 16
}

function NavTabs({
  label,
  items,
  actual,
}: {
  label: string
  items: { label: string; href: string }[]
  actual: string
}) {
  return (
    <nav aria-label={label} data-slot="tabs-list" className={lista}>
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          ref={i.href === actual ? aLaVista : undefined}
          aria-current={i.href === actual ? "page" : undefined}
          className={cn(
            pestana,
            "aria-[current=page]:border-primary aria-[current=page]:text-foreground"
          )}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  )
}

const Tabs = TabsPrimitive.Root

function TabsList({ className, ...props }: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(lista, className as string)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        pestana,
        "data-active:border-primary data-active:text-foreground",
        className as string
      )}
      {...props}
    />
  )
}

const TabsContent = TabsPrimitive.Panel

export { NavTabs, Tabs, TabsList, TabsTrigger, TabsContent }
