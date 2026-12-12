"use client"

import { useState } from "react"

import { MapaLugar } from "@/components/panel/mapa"
import { MiCuentaTabs } from "@/components/panel/mi-cuenta-tabs"
import { PageHead } from "@/components/panel/page-head"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAhora } from "@/lib/ahora"
import {
  conEjemplos,
  diaCorto,
  diaSemana,
  entradaDeTurno,
  estadoDe,
  fechaDe,
  fechaLarga,
  horaDe,
  marcas,
  puntoDe,
  registros,
  sumarDias,
  type Marca,
} from "@/lib/asistencia"
import { useSesion } from "@/lib/session"
import { aLas, hora12, porHora, rango, turnos, type Franja } from "@/lib/turnos"
import type { Usuario } from "@/lib/usuarios"

export function MiAsistencia() {
  const { usuario } = useSesion()
  return usuario ? <Entrada usuario={usuario} /> : null
}

/** «8:00 a. m. a 12:00 m. y 2:00 a 6:00 p. m.» */
function horario(franjas: Franja[]) {
  const textos = franjas.map((f) => rango(f.inicio, f.fin))
  return textos.length < 2
    ? textos[0]
    : `${textos.slice(0, -1).join(", ")} y ${textos.at(-1)}`
}

function Entrada({ usuario }: { usuario: Usuario }) {
  const ahora = useAhora()
  const hoy = fechaDe(ahora)
  const cuadro = turnos.useValor()
  const lista = conEjemplos(marcas.useValor(), ahora)
  const [fase, setFase] = useState<"lista" | "leyendo" | "error">("lista")
  const [recien, setRecien] = useState(false)

  const marca = lista.find((m) => m.usuario === usuario.id && m.fecha === hoy)
  const deHoy = (cuadro[usuario.id] ?? [])
    .filter((f) => f.dia === diaSemana(hoy))
    .sort(porHora)
  const enTurno = deHoy.filter((f) => f.tipo === "turno")
  const enGuardia = deHoy.filter((f) => f.tipo === "guardia")
  const anteriores = registros({
    personas: [usuario],
    cuadro,
    lista,
    desde: sumarDias(hoy, -60),
    hasta: sumarDias(hoy, -1),
    ahora,
  }).slice(0, 4)

  function marcar() {
    setFase("leyendo")
    if (!navigator.geolocation) return setFase("error")
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        /* La hora es la del momento en que llega la ubicación. */
        const momento = new Date()
        const fecha = fechaDe(momento)
        const nueva: Marca = {
          usuario: usuario.id,
          fecha,
          hora: horaDe(momento),
          desde: entradaDeTurno(turnos.leer(), usuario.id, fecha),
          /* Sin proveedor de mapas no hay dirección: se guardan las coordenadas. */
          lugar: `Ubicación ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`,
          punto: puntoDe(usuario.id),
        }
        marcas.guardar([
          ...marcas
            .leer()
            .filter((m) => m.usuario !== usuario.id || m.fecha !== fecha),
          nueva,
        ])
        setRecien(true)
        setFase("lista")
      },
      () => setFase("error"),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 }
    )
  }

  const estado = marca && estadoDe({ desde: marca.desde, marca })

  return (
    <>
      <PageHead
        title="Mi cuenta"
        subtitle="Tus datos, tu contraseña y tu entrada de cada día."
      />
      <MiCuentaTabs actual="/mi-cuenta/asistencia" />

      {marca && recien && (
        <Alert variant="success" className="font-semibold">
          Registramos tu entrada {aLas(marca.hora)} ¡Buen día, {usuario.nombre}!
        </Alert>
      )}
      {!marca && fase === "error" && (
        <Alert variant="info">
          No pudimos leer tu ubicación, así que tu entrada no quedó registrada.
        </Alert>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Card className="gap-4 p-6">
          <div>
            <h2 className="text-[22px]">{fechaLarga(hoy)}</h2>
            <p className="text-sm text-muted-foreground">
              {enTurno.length
                ? `Tu turno: ${horario(enTurno)}`
                : "Hoy no tienes turno."}
            </p>
            {enGuardia.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Tu guardia: {horario(enGuardia)}
              </p>
            )}
          </div>

          <div className="flex flex-col items-center py-4 text-center">
            <b className="text-5xl tabular-nums">
              {hora12(marca ? marca.hora : horaDe(ahora))}
            </b>
            <span className="text-sm text-muted-foreground">
              {marca
                ? "Hora de tu entrada"
                : "Todavía no has marcado tu entrada"}
            </span>
          </div>

          {marca && estado ? (
            <>
              <Badge variant={estado.variante}>{estado.texto}</Badge>
              <MapaLugar lugar={marca.lugar} />
            </>
          ) : (
            <>
              {fase === "error" && (
                <ol className="list-decimal space-y-1.5 pl-5 text-sm">
                  <li>Permite la ubicación para este sitio en tu navegador.</li>
                  <li>Comprueba que el GPS del equipo esté encendido.</li>
                  <li>Vuelve a intentarlo.</li>
                </ol>
              )}
              <Button
                size="lg"
                className="w-full"
                disabled={fase === "leyendo"}
                onClick={marcar}
              >
                {fase === "leyendo"
                  ? "Leyendo tu ubicación…"
                  : fase === "error"
                    ? "Volver a intentar"
                    : "Ya entré"}
              </Button>
              {fase !== "error" && (
                <p className="text-sm text-muted-foreground">
                  Al pulsar guardamos la hora y tu ubicación. El navegador te
                  pedirá permiso.
                </p>
              )}
            </>
          )}
        </Card>

        <Card className="gap-3.5 p-6">
          <h2 className="text-[22px]">Tus últimos días</h2>
          {anteriores.length === 0 ? (
            <p className="text-muted-foreground">
              Todavía no tienes días registrados.
            </p>
          ) : (
            <Table label="Tus últimos días">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-3">Día</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Turno desde
                  </TableHead>
                  <TableHead>Entrada</TableHead>
                  <TableHead className="pr-3 text-right">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {anteriores.map((r) => {
                  const e = estadoDe(r)
                  return (
                    <TableRow key={r.fecha}>
                      <TableCell className="pl-3">
                        {diaCorto(r.fecha, hoy)}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {r.desde ? hora12(r.desde) : "—"}
                      </TableCell>
                      <TableCell>
                        {r.marca ? hora12(r.marca.hora) : "—"}
                      </TableCell>
                      <TableCell className="pr-3 text-right">
                        <Badge variant={e.variante}>{e.texto}</Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>
    </>
  )
}
