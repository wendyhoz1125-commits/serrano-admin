"use client"

/* El contrato se escribe y se lee como una hoja: lo que se ve es lo que sale
   en el PDF. Sin librerías: usa la edición propia del navegador. */
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  Bold,
  Italic,
  List,
  ListOrdered,
  Plus,
  Printer,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

const PERMITIDAS =
  "P DIV BR B STRONG I EM U H1 H2 H3 UL OL LI SPAN BLOCKQUOTE".split(" ")

/* Se guarda HTML: solo pasan estas etiquetas y la alineación. */
export function limpiar(html: string) {
  if (typeof window === "undefined") return ""
  const doc = new DOMParser().parseFromString(html, "text/html")
  for (const el of [...doc.body.querySelectorAll("*")].reverse()) {
    if (!PERMITIDAS.includes(el.tagName)) {
      if (["SCRIPT", "STYLE"].includes(el.tagName)) el.remove()
      else el.replaceWith(...el.childNodes)
      continue
    }
    const alineado = (el as HTMLElement).style.textAlign
    for (const { name } of [...el.attributes]) el.removeAttribute(name)
    if (alineado) el.setAttribute("style", `text-align: ${alineado}`)
  }
  return doc.body.innerHTML
}

export const sinTexto = (html: string) =>
  !html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim()

const HOJA =
  "mx-auto min-h-[520px] w-full max-w-[794px] bg-white px-6 py-8 font-serif text-[15px] leading-relaxed text-neutral-900 shadow-md outline-none sm:px-16 sm:py-14 [&_h1]:mb-4 [&_h1]:text-center [&_h1]:text-xl [&_h1]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-bold [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6"

function imprimir(html: string, titulo = "Contrato") {
  const marco = document.createElement("iframe")
  marco.style.cssText = "position:fixed;width:0;height:0;border:0"
  marco.srcdoc = `<!doctype html><meta charset="utf-8"><title>${titulo}</title><style>@page{size:A4;margin:25mm}body{font:12pt/1.6 Georgia,serif;color:#111}h1{font-size:16pt;text-align:center}h2{font-size:12pt}</style>${limpiar(html)}`
  marco.onload = () => {
    marco.contentWindow?.addEventListener("afterprint", () => marco.remove())
    marco.contentWindow?.print()
  }
  document.body.appendChild(marco)
}

function BotonPdf({ html, titulo }: { html: string; titulo?: string }) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="ml-auto"
      onClick={() => imprimir(html, titulo)}
    >
      <Printer aria-hidden />
      Ver como PDF
    </Button>
  )
}

export function HojaContrato({
  html,
  titulo,
}: {
  html: string
  titulo?: string
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex">
        <BotonPdf html={html} titulo={titulo} />
      </div>
      <div className="max-h-[55vh] overflow-y-auto rounded-lg bg-muted p-3 group-data-[ampliado]/dialog:h-[calc(100dvh-280px)] group-data-[ampliado]/dialog:max-h-none">
        <div
          className={HOJA}
          dangerouslySetInnerHTML={{ __html: limpiar(html) }}
        />
      </div>
    </div>
  )
}

type Grupo = {
  grupo: string
  campos: readonly (readonly [clave: string, nombre: string])[]
}

const simple = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")

function Variables({
  variables,
  ejemplos,
  onElegir,
  conservar,
}: {
  variables: readonly Grupo[]
  ejemplos?: Record<string, string>
  onElegir: (clave: string) => void
  conservar: (e: React.MouseEvent) => void
}) {
  const [busqueda, setBusqueda] = useState("")
  const q = simple(busqueda.trim())
  const grupos = variables
    .map((g) => ({
      grupo: g.grupo,
      campos: g.campos.filter(([, nombre]) =>
        simple(`${nombre} ${g.grupo}`).includes(q)
      ),
    }))
    .filter((g) => g.campos.length)

  return (
    <aside
      aria-label="Variables"
      className="flex max-h-72 flex-col border-b border-border lg:max-h-[65vh] lg:border-b-0 lg:border-l"
    >
      <div className="flex flex-col gap-2 border-b border-border p-3">
        <b>Datos automáticos</b>
        <p className="text-sm text-muted-foreground">
          Pon el cursor en la hoja y pulsa un dato para insertarlo.
        </p>
        <Input
          type="search"
          aria-label="Buscar dato"
          placeholder="Buscar dato"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>
      <div className="overflow-y-auto p-2">
        {grupos.map((g) => (
          <div key={g.grupo} role="group" aria-label={g.grupo}>
            <h3 className="px-2 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {g.grupo}
            </h3>
            {g.campos.map(([clave, nombre]) => (
              <button
                key={clave}
                type="button"
                onMouseDown={conservar}
                onClick={() => onElegir(clave)}
                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{nombre}</span>
                  {ejemplos?.[clave] && (
                    <span className="block truncate text-xs text-muted-foreground">
                      Ej. {ejemplos[clave]}
                    </span>
                  )}
                </span>
                <Plus aria-hidden className="size-4 shrink-0" />
              </button>
            ))}
          </div>
        ))}
        {!grupos.length && (
          <p className="p-2 text-sm text-muted-foreground">
            No hay un dato con ese nombre.
          </p>
        )}
      </div>
    </aside>
  )
}

const BOTONES = [
  ["bold", "Negrita", Bold],
  ["italic", "Cursiva", Italic],
  ["underline", "Subrayado", Underline],
  ["justifyLeft", "Alinear a la izquierda", AlignLeft],
  ["justifyCenter", "Centrar", AlignCenter],
  ["justifyFull", "Justificar", AlignJustify],
  ["insertUnorderedList", "Viñetas", List],
  ["insertOrderedList", "Numeración", ListOrdered],
  ["undo", "Deshacer", Undo2],
  ["redo", "Rehacer", Redo2],
] as const

const ESTILOS = [
  ["h1", "Título"],
  ["h2", "Subtítulo"],
  ["p", "Texto"],
] as const

/** El texto inicial se toma al montar; para reemplazarlo, cambia la `key`. */
export function EditorContrato({
  inicial,
  variables = [],
  ejemplos,
  alto,
  titulo,
  onChange,
}: {
  inicial: string
  variables?: readonly Grupo[]
  ejemplos?: Record<string, string>
  alto?: string
  titulo?: string
  onChange: (html: string) => void
}) {
  const hoja = useRef<HTMLDivElement>(null)
  const [primero] = useState(inicial)
  const [actual, setActual] = useState(inicial)

  useEffect(() => {
    if (hoja.current) hoja.current.innerHTML = limpiar(primero)
  }, [primero])

  useEffect(() => {
    const nodo = hoja.current
    if (!nodo || typeof Highlight === "undefined") return
    const claves = new Set(
      variables.flatMap((g) => g.campos.map(([clave]) => clave))
    )
    const rangos: Range[] = []
    const textos = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT)
    while (textos.nextNode()) {
      const t = textos.currentNode
      for (const m of t.textContent!.matchAll(/\{([a-z_]+)\}/g)) {
        if (!claves.has(m[1])) continue
        const rango = new Range()
        rango.setStart(t, m.index)
        rango.setEnd(t, m.index + m[0].length)
        rangos.push(rango)
      }
    }
    CSS.highlights.set("variables", new Highlight(...rangos))
    return () => void CSS.highlights.delete("variables")
  }, [actual, variables])

  function cambio() {
    const html = hoja.current?.innerHTML ?? ""
    setActual(html)
    onChange(html)
  }

  function orden(comando: string, valor?: string) {
    hoja.current?.focus()
    document.execCommand(comando, false, valor)
    cambio()
  }

  /* Sin esto, al pulsar la barra se perdería lo seleccionado. */
  const conservar = (e: React.MouseEvent) => e.preventDefault()

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div
        role="toolbar"
        aria-label="Formato del texto"
        className="flex flex-wrap items-center gap-1 border-b border-border bg-background p-2"
      >
        {ESTILOS.map(([etiqueta, nombre]) => (
          <Button
            key={etiqueta}
            type="button"
            size="sm"
            variant="ghost"
            onMouseDown={conservar}
            onClick={() => orden("formatBlock", etiqueta)}
          >
            {nombre}
          </Button>
        ))}
        {BOTONES.map(([comando, nombre, Icono]) => (
          <Button
            key={comando}
            type="button"
            size="sm"
            variant="ghost"
            aria-label={nombre}
            title={nombre}
            onMouseDown={conservar}
            onClick={() => orden(comando)}
          >
            <Icono aria-hidden />
          </Button>
        ))}
        <BotonPdf html={actual} titulo={titulo} />
      </div>
      <div
        className={cn(
          variables.length > 0 && "lg:grid lg:grid-cols-[minmax(0,1fr)_290px]"
        )}
      >
        {variables.length > 0 && (
          <Variables
            variables={variables}
            ejemplos={ejemplos}
            onElegir={(clave) => orden("insertText", `{${clave}}`)}
            conservar={conservar}
          />
        )}
        <div
          className={cn(
            "max-h-[65vh] overflow-y-auto bg-muted p-3 lg:order-first",
            alto,
            "group-data-[ampliado]/dialog:h-[calc(100dvh-260px)] group-data-[ampliado]/dialog:max-h-none"
          )}
        >
          <div
            ref={hoja}
            role="textbox"
            aria-multiline
            aria-label="Texto del contrato"
            contentEditable
            suppressContentEditableWarning
            className={HOJA}
            onInput={cambio}
            onPaste={(e) => {
              /* Lo pegado entra sin el formato de origen. */
              e.preventDefault()
              orden("insertText", e.clipboardData.getData("text/plain"))
            }}
          />
        </div>
      </div>
      {/* Las variables reconocidas se ven resaltadas en la hoja. */}
      <style>
        {"::highlight(variables){background-color:#fde68a;color:#713f12}"}
      </style>
    </div>
  )
}
