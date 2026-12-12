import { ArrowLeft, Check, CircleAlert } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { LanguageMenu } from "@/components/panel/language-menu"
import { ThemeToggle } from "@/components/panel/theme-toggle"
import { cn } from "@/lib/utils"

export type AuthCopy = {
  eyebrow: string
  title: string
  text: string
  items: string[]
}

/** Pantallas de acceso: panel oscuro (solo escritorio) y el formulario. */
export function AuthShell({
  copy,
  volver,
  children,
}: {
  copy: AuthCopy
  volver?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="grid min-h-dvh w-full lg:grid-cols-2">
      <aside className="on-dark relative hidden flex-col gap-10 overflow-hidden bg-primary p-10 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto xl:p-14">
        <div aria-hidden className="absolute inset-0">
          <Image
            src="/fotos/hero-torres.jpg"
            alt=""
            fill
            loading="eager"
            sizes="50vw"
            className="object-cover contrast-[1.05] grayscale"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,12,13,0.78)_0%,rgba(26,28,30,0.72)_55%,rgba(11,12,13,0.88)_100%)]" />
        </div>
        <Image
          src="/brand/logo-serrano-inmobiliaria.png"
          loading="eager"
          alt="Serrano Inmobiliaria"
          width={157}
          height={60}
          className="relative h-[60px] w-auto self-start brightness-0 invert"
        />
        <div className="relative my-auto flex flex-col gap-6">
          <p className="text-base font-semibold tracking-[0.06em] text-[#e3e6e9] uppercase">
            {copy.eyebrow}
          </p>
          <h1 className="text-[clamp(28px,3.4vw,40px)] leading-[1.1] text-white">
            {copy.title}
          </h1>
          <p className="max-w-[560px] text-lg text-[#e4e7ea]">{copy.text}</p>
          <ul className="grid max-w-[560px] gap-3 text-[#f1f3f4]">
            {copy.items.map((t) => (
              <li key={t} className="flex items-start gap-3 leading-snug">
                <Check
                  aria-hidden
                  strokeWidth={3}
                  className="mt-1 size-4 flex-none"
                />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="flex min-w-0 flex-col gap-8 px-5 pt-4 pb-14 md:px-14">
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
          {volver ? (
            <Link
              href="/acceso"
              className="flex items-center gap-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              <ArrowLeft aria-hidden className="size-4" />
              Volver a iniciar sesión
            </Link>
          ) : (
            <Image
              src="/brand/logo-serrano-inmobiliaria.png"
              loading="eager"
              alt="Serrano Inmobiliaria"
              width={157}
              height={60}
              className="h-10 w-auto lg:invisible dark:brightness-0 dark:invert"
            />
          )}
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <LanguageMenu />
          </div>
        </div>
        <main
          id="contenido"
          tabIndex={-1}
          className="mx-auto my-auto flex w-full max-w-[560px] flex-col gap-6 outline-none"
        >
          {children}
        </main>
      </section>
    </div>
  )
}

/** Tarjeta del formulario de acceso. */
export function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6 md:p-10">
      {children}
    </div>
  )
}

export function AuthTitle({
  title,
  children,
}: {
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="text-[26px] leading-tight">{title}</h2>
      {children && <p className="text-muted-foreground">{children}</p>}
    </div>
  )
}

export function StatusIcon({ kind }: { kind: "ok" | "warn" }) {
  const Icon = kind === "ok" ? Check : CircleAlert
  return (
    <span
      aria-hidden
      className={cn(
        "pop-in flex size-14 items-center justify-center rounded-full border-2",
        kind === "ok"
          ? "border-success bg-success-soft text-success"
          : "border-input bg-accent text-foreground"
      )}
    >
      <Icon className="size-7" strokeWidth={2.8} />
    </span>
  )
}
