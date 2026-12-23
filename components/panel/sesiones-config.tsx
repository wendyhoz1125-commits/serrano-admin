"use client"

/* La agenda de cada fotógrafo. La web ofrece la del encargado cuando el
   propietario pide la sesión de fotos. */
import { History, X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Campo, Casilla } from "@/components/panel/campo"
import {
  FormularioConfig,
  Nota,
  type Cambio,
} from "@/components/panel/configuracion-partes"
import { DiaTramos } from "@/components/panel/dia-tramos"
import { Seccion } from "@/components/panel/formulario"
import { PageHead } from "@/components/panel/page-head"
import { SinPermiso } from "@/components/panel/sin-permiso"
import { Volver } from "@/components/panel/volver"
import { Alert } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Input, Label, Select } from "@/components/ui/input"
import { Tip } from "@/components/ui/tooltip"
import { publicaciones } from "@/lib/casos"
import { anotarAjuste } from "@/lib/historial-ajustes"
import { useResumen } from "@/lib/inicio"
import {
  agendaDe,
  configSesiones,
  DIAS,
  errorDe,
  horaCorta,
  horasDe,
  horasSesion,
  textoTramos,
  type AgendaFotografo,
  type ConfigSesiones,
} from "@/lib/sesiones"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"

/** AAAA-MM-DD en la hora local. */
const hoy = () => new Date().toLocaleDateString("sv-SE")
const fechaLarga = (fecha: string) =>
  new Date(`${fecha}T00:00`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })

export function ConfiguracionSesiones() {
  const { publicaciones: ve } = useResumen()
  const { puede } = useSesion()
  /* Fuera del formulario, que se vuelve a montar al guardar. */
  const [aviso, setAviso] = useState("")
  const [viendo, setViendo] = useState("")
  const config = configSesiones.useValor()
  if (!ve) return <SinPermiso seccion="Publicaciones y ofertas" />
  return (
    <>
      <Volver href="/publicaciones" />
      <PageHead
        title="Sesiones de fotos"
        subtitle="La agenda de los fotógrafos. De aquí salen los días y las horas que ve el propietario."
        actions={
          <Tip label="Trazabilidad">
            <Link
              href="/publicaciones/trazabilidad?de=sesiones"
              aria-label="Trazabilidad"
              className={buttonVariants({
                variant: "outline",
                size: "icon",
                className: "max-sm:ml-auto",
              })}
            >
              <History aria-hidden />
            </Link>
          </Tip>
        }
      />
      {aviso && <Alert variant="success">{aviso}</Alert>}
      <Formulario
        key={JSON.stringify(config)}
        config={config}
        viendo={viendo || config.encargado}
        onVer={setViendo}
        onListo={setAviso}
        edita={puede("modificar-cualquier-publicacion")}
      />
    </>
  )
}

function Formulario({
  config: antes,
  viendo,
  onVer,
  onListo,
  edita,
}: {
  config: ConfigSesiones
  viendo: string
  onVer: (id: string) => void
  onListo: (aviso: string) => void
  edita: boolean
}) {
  const equipo = usuarios.useValor()
  const citas = publicaciones.useValor()
  const { usuario } = useSesion()
  const [d, setD] = useState(antes)
  const [cerrar, setCerrar] = useState("")

  const fotografos = equipo.filter((u) => u.tipos.includes("Fotógrafo"))
  const lista = fotografos.length ? fotografos : equipo
  const nombreDe = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }
  const agenda = agendaDe(d, viendo)

  const poner = (cambio: Partial<ConfigSesiones>) => {
    setD({ ...d, ...cambio })
    onListo("")
  }
  const ponerAgenda = (cambio: Partial<AgendaFotografo>) =>
    poner({ agendas: { ...d.agendas, [viendo]: { ...agenda, ...cambio } } })

  /* El primer día que atiende sirve de ejemplo. */
  const muestra = DIAS.find(([n]) => agenda.dias[n].length)
  const ejemplo =
    muestra && d.duracion >= 30
      ? horasDe(agenda.dias[muestra[0]], d.duracion).map(horaCorta)
      : []
  /* Las citas que ya estaban y el cambio deja por fuera. */
  const fuera = citas.filter(
    ({ sesion: s }) =>
      s &&
      !s.lista &&
      s.fecha >= hoy() &&
      horasSesion(antes, s.fotografo, s.fecha).includes(s.hora) &&
      !horasSesion(d, s.fotografo, s.fecha).includes(s.hora)
  )

  function guardar(motivo: string) {
    const dentro = (n: number, min: number, max: number) =>
      Number.isInteger(n) && n >= min && n <= max
    const mal = Object.keys(d.agendas).find((id) =>
      d.agendas[id].dias.some(errorDe)
    )
    if (mal) return `Revisa los tramos marcados de ${nombreDe(mal)}.`
    if (!dentro(d.duracion, 30, 240))
      return "La sesión dura entre 30 y 240 minutos."
    if (!dentro(d.antelacion, 1, 168))
      return "La antelación va de 1 a 168 horas."
    if (!agendaDe(d, d.encargado).dias.some((t) => horasDe(t, d.duracion)[0]))
      return `${nombreDe(d.encargado)} no tiene ninguna hora en la que quepa una sesión.`

    const cambios: Cambio[] = [
      ["Fotógrafo encargado", nombreDe(d.encargado), nombreDe(antes.encargado)],
      ["Duración de la sesión", `${d.duracion} min`, `${antes.duracion} min`],
      ["Antelación", `${d.antelacion} h`, `${antes.antelacion} h`],
      ...Object.keys(d.agendas).flatMap((id): Cambio[] => {
        const ahora = agendaDe(d, id)
        const previa = agendaDe(antes, id)
        const cerradas = (a: AgendaFotografo) =>
          a.cerradas.map(fechaLarga).join(", ") || "Ninguno"
        const de = `Agenda de ${nombreDe(id)} · `
        return [
          ...DIAS.map(([n, nombre]): Cambio => [
            de + nombre,
            textoTramos(ahora.dias[n]),
            textoTramos(previa.dias[n]),
          ]),
          [de + "Días que no atiende", cerradas(ahora), cerradas(previa)],
        ]
      }),
    ]
    if (
      !anotarAjuste(
        "sesiones",
        usuario ? nombreCompleto(usuario) : "Equipo Serrano",
        "Cambió la configuración de las sesiones",
        cambios.filter(([, ahora, previo]) => ahora !== previo),
        motivo
      ) ||
      !configSesiones.guardar(d)
    )
      return "No pudimos guardar: el navegador no tiene espacio."
    onListo(
      "Guardamos la agenda. El sitio puede tardar hasta 5 minutos en mostrarla."
    )
  }

  return (
    <FormularioConfig
      edita={edita}
      cambiado={JSON.stringify(d) !== JSON.stringify(antes)}
      onGuardar={guardar}
      onDescartar={() => setD(antes)}
    >
      <Nota>
        La web muestra un calendario con los días y las horas libres del
        fotógrafo encargado, igual que en las visitas. No ofrece festivos ni las
        horas que ya tienen sesión.
      </Nota>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="gap-3 p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Field className="w-full max-w-xs">
              <Label htmlFor="fotografo">Agenda de</Label>
              <Select
                id="fotografo"
                value={viendo}
                onChange={(e) => onVer(e.target.value)}
              >
                {lista.map((u) => (
                  <option key={u.id} value={u.id}>
                    {nombreCompleto(u)}
                  </option>
                ))}
              </Select>
            </Field>
            <Casilla
              label="Es el encargado: la web ofrece su agenda"
              checked={d.encargado === viendo}
              disabled={!edita || d.encargado === viendo}
              onChange={() => poner({ encargado: viendo })}
            />
          </div>
          <ul className="flex flex-col divide-y">
            {DIAS.map(([n, nombre]) => (
              <DiaTramos
                key={n}
                nombre={nombre}
                tramos={agenda.dias[n]}
                edita={edita}
                onChange={(t) =>
                  ponerAgenda({
                    dias: agenda.dias.map((x, k) => (k === n ? t : x)),
                  })
                }
              />
            ))}
          </ul>
        </Card>
        <div className="flex flex-col gap-5">
          <Card className="gap-5 p-5">
            <Seccion
              titulo="Días que no atiende"
              nota="Vacaciones, permisos o un día ya ocupado. Los festivos ya no se ofrecen."
            >
              {agenda.cerradas.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {agenda.cerradas.map((f) => (
                    <li
                      key={f}
                      className="flex items-center gap-1 rounded-lg border border-border py-0.5 pr-0.5 pl-3 text-sm font-medium"
                    >
                      <span className="first-letter:uppercase">
                        {fechaLarga(f)}
                      </span>
                      {edita && (
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Volver a atender el ${fechaLarga(f)}`}
                          onClick={() =>
                            ponerAgenda({
                              cerradas: agenda.cerradas.filter((x) => x !== f),
                            })
                          }
                        >
                          <X aria-hidden />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {edita && (
                <div className="flex flex-wrap items-end gap-2">
                  <Field>
                    <Label htmlFor="cerrar">Fecha</Label>
                    <Input
                      id="cerrar"
                      type="date"
                      className="w-44"
                      min={hoy()}
                      value={cerrar}
                      onChange={(e) => setCerrar(e.target.value)}
                    />
                  </Field>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={
                      cerrar < hoy() || agenda.cerradas.includes(cerrar)
                    }
                    onClick={() => {
                      ponerAgenda({
                        cerradas: [...agenda.cerradas, cerrar].sort(),
                      })
                      setCerrar("")
                    }}
                  >
                    Agregar
                  </Button>
                </div>
              )}
            </Seccion>
            <Seccion titulo="Cada sesión">
              <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
                <Campo
                  id="duracion"
                  label="Duración (minutos)"
                  type="number"
                  min={30}
                  value={d.duracion || ""}
                  onChange={(e) => poner({ duracion: Number(e.target.value) })}
                />
                <Campo
                  id="antelacion"
                  label="Antelación (horas)"
                  type="number"
                  min={1}
                  value={d.antelacion || ""}
                  onChange={(e) =>
                    poner({ antelacion: Number(e.target.value) })
                  }
                />
              </div>
              <p aria-live="polite" className="text-sm text-muted-foreground">
                {muestra && ejemplo.length
                  ? `Un ${muestra[1].toLowerCase()} la web ofrece: ${ejemplo.join(", ")}`
                  : "Con esta agenda la web no ofrece ninguna hora."}
              </p>
            </Seccion>
          </Card>
          {fuera.length > 0 && (
            <Card role="status" className="gap-3 p-5">
              <h2 className="text-xl">
                {fuera.length === 1
                  ? "Queda 1 sesión por fuera"
                  : `Quedan ${fuera.length} sesiones por fuera`}
              </h2>
              <p className="text-muted-foreground">
                No se cancelan. Si hace falta, reagéndalas en su publicación.
              </p>
              <ul className="flex flex-col divide-y">
                {fuera.map((p) => (
                  <li key={p.id} className="py-2">
                    <Link
                      href={`/publicaciones/revisar?id=${p.id}`}
                      className="font-semibold underline"
                    >
                      {p.titulo}
                    </Link>
                    <span className="block text-muted-foreground">
                      {fechaLarga(p.sesion!.fecha)}, {horaCorta(p.sesion!.hora)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </FormularioConfig>
  )
}
