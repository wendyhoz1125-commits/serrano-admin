"use client"

import { useSearchParams } from "next/navigation"
import { useState } from "react"

import { MensajeError } from "@/components/panel/campo"
import { Confirmar } from "@/components/panel/confirmar"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, Input, Label } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  abierta,
  alcanza,
  reemplazar,
  solicitudes,
  type EstadoSolicitud,
  type Solicitud,
} from "@/lib/casos"
import { pesos } from "@/lib/inmuebles"
import { useSesion } from "@/lib/session"
import { cn } from "@/lib/utils"

const ESPERA: Record<EstadoSolicitud, string> = {
  Cotizando: "El equipo: subir cotización",
  "Falta un paso": "El cliente: subir fotos",
  "Cotización lista": "El cliente: elegir opción",
  "Póliza activa": "Nadie",
  "En estudio": "El equipo: respuesta del banco",
  "Pide documentos": "El cliente: subir documentos",
  Aprobado: "Nadie",
  "No aprobado": "Nadie",
}

const insignia = (e: EstadoSolicitud) =>
  e === "Póliza activa" || e === "Aprobado"
    ? "success"
    : e === "No aprobado"
      ? "destructive"
      : e === "Cotizando" || e === "En estudio"
        ? "secondary"
        : "info"

export function SolicitudesView() {
  const { usuario, puede } = useSesion()
  const todas = solicitudes.useValor()
  const inicial = useSearchParams().get("id")
  const [id, setId] = useState(inicial)
  const [clase, setClase] = useState<Solicitud["clase"]>(
    inicial?.startsWith("CR") ? "credito" : "seguro"
  )
  const [aviso, setAviso] = useState("")

  if (!puede("ver-cualquier-solicitud") && !puede("ver-solo-sus-solicitudes"))
    return <SinPermiso seccion="Créditos y seguros" />

  const mias = todas.filter(
    alcanza(usuario?.id, puede)(
      "ver-cualquier-solicitud",
      "ver-solo-sus-solicitudes"
    )
  )
  const visibles = mias.filter((s) => s.clase === clase)
  const elegida = visibles.find((s) => s.id === id) ?? visibles[0]

  return (
    <>
      <PageHead
        title="Créditos y seguros"
        subtitle="Solicitudes que los clientes envían desde su cuenta."
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <Tabs
        value={clase}
        onValueChange={(v) => setClase(v as Solicitud["clase"])}
      >
        <TabsList aria-label="Tipo de solicitud">
          {(
            [
              ["seguro", "Seguros"],
              ["credito", "Créditos"],
            ] as const
          ).map(([valor, nombre]) => (
            <TabsTrigger key={valor} value={valor}>
              {nombre} abiertos ·{" "}
              {mias.filter((s) => s.clase === valor && abierta(s)).length}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Table label="Solicitudes">
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>{clase === "seguro" ? "Seguro" : "Banco"}</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead>Espera a</TableHead>
            <TableHead>
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visibles.map((s) => (
            <TableRow
              key={s.id}
              className={cn(s.id === elegida?.id && "bg-muted")}
            >
              <TableCell className="font-semibold">{s.id}</TableCell>
              <TableCell>{s.cliente}</TableCell>
              <TableCell>{s.producto}</TableCell>
              <TableCell>
                <Badge variant={insignia(s.estado)}>{s.estado}</Badge>
              </TableCell>
              <TableCell>{ESPERA[s.estado]}</TableCell>
              <TableCell className="text-right">
                <Button
                  size="sm"
                  variant="outline"
                  aria-pressed={s.id === elegida?.id}
                  onClick={() => setId(s.id)}
                >
                  Abrir
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {visibles.length === 0 && (
            <TableRow>
              <TableCell colSpan={6}>
                No tienes solicitudes de este tipo.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {elegida && <Detalle key={elegida.id} s={elegida} onListo={setAviso} />}
    </>
  )
}

function Detalle({
  s,
  onListo,
}: {
  s: Solicitud
  onListo: (t: string) => void
}) {
  const { usuario, puede } = useSesion()
  const gestiona = alcanza(usuario?.id, puede)(
    "gestionar-cualquier-solicitud",
    "gestionar-solo-sus-solicitudes"
  )(s)
  const cambiar = (estado: EstadoSolicitud, aviso: string) => {
    reemplazar(solicitudes, { ...s, estado })
    onListo(aviso)
  }

  return (
    <Card aria-label={`Solicitud ${s.id}`} className="gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]">
          {s.id} ·{" "}
          {s.clase === "seguro"
            ? `Seguro de ${s.producto.toLowerCase()}`
            : `Crédito con ${s.producto}`}
        </h2>
        <Badge variant={insignia(s.estado)}>{s.estado}</Badge>
      </div>
      <p className="text-muted-foreground">
        {s.cliente} · {s.inmueble} · enviada {s.cuando} ·{" "}
        {s.clase === "seguro" ? "valor asegurado" : "monto"} {pesos(s.valor)}
      </p>
      {s.cotizacion && (
        <p>
          Cotización cargada: <b>{s.cotizacion.aseguradora}</b>,{" "}
          {pesos(s.cotizacion.mensual)} al mes.
        </p>
      )}
      {gestiona && abierta(s) && (
        <div className="flex flex-wrap gap-3">
          {s.estado === "Cotizando" && <Cotizar s={s} onListo={onListo} />}
          {(s.estado === "Falta un paso" || s.estado === "Pide documentos") && (
            <Button
              onClick={() =>
                onListo(
                  `Le enviamos un recordatorio a ${s.cliente}. (Modo de prueba: no se envía nada.)`
                )
              }
            >
              Recordar al cliente
            </Button>
          )}
          {s.estado === "En estudio" && (
            <>
              <Confirmar
                boton="Registrar aprobación"
                titulo="Registrar aprobación"
                detalle={`El banco aprobó el crédito de ${s.cliente}.`}
                onConfirmar={() => cambiar("Aprobado", "Crédito aprobado.")}
              />
              <Confirmar
                boton="Pedir documentos"
                variant="outline"
                titulo="Pedir documentos"
                detalle={`La solicitud queda esperando a ${s.cliente}.`}
                onConfirmar={() =>
                  cambiar("Pide documentos", "Pediste documentos al cliente.")
                }
              />
              <Confirmar
                boton="No aprobado"
                variant="destructive"
                titulo="Registrar que no se aprobó"
                detalle="La solicitud se cierra. No se puede deshacer."
                onConfirmar={() =>
                  cambiar(
                    "No aprobado",
                    "Registraste el crédito como no aprobado."
                  )
                }
              />
            </>
          )}
        </div>
      )}
    </Card>
  )
}

function Cotizar({
  s,
  onListo,
}: {
  s: Solicitud
  onListo: (t: string) => void
}) {
  const [abierto, setAbierto] = useState(false)
  const [aseguradora, setAseguradora] = useState("")
  const [mensual, setMensual] = useState("")
  const [error, setError] = useState("")

  function guardar(e: React.FormEvent) {
    e.preventDefault()
    const valor = Number(mensual.replace(/\D/g, ""))
    if (!aseguradora.trim() || !valor)
      return setError("Escribe la aseguradora y el valor mensual.")
    reemplazar(solicitudes, {
      ...s,
      estado: "Cotización lista",
      cotizacion: { aseguradora: aseguradora.trim(), mensual: valor },
    })
    setAbierto(false)
    onListo(`Subiste la cotización de ${s.id}.`)
  }

  return (
    <>
      <Button onClick={() => setAbierto(true)}>Subir cotización</Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent
          title="Subir cotización"
          description={`${s.id} · ${s.cliente}`}
        >
          <form onSubmit={guardar} className="flex flex-col gap-4">
            <Field>
              <Label htmlFor="aseguradora">Aseguradora</Label>
              <Input
                id="aseguradora"
                value={aseguradora}
                onChange={(e) => setAseguradora(e.target.value)}
              />
            </Field>
            <Field>
              <Label htmlFor="mensual">Valor mensual (pesos)</Label>
              <Input
                id="mensual"
                inputMode="numeric"
                value={mensual}
                onChange={(e) => setMensual(e.target.value)}
              />
            </Field>
            <MensajeError id="cotizacion-error">{error}</MensajeError>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button type="submit">Guardar cotización</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
