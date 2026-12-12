"use client"

/* Con el contrato firmado, el cliente decide: agendar fotografía profesional
   o publicar de una vez. */
import { useRouter } from "next/navigation"
import { useState } from "react"

import { SubirFotos } from "@/components/panel/asistente"
import { CampoMotivo } from "@/components/panel/campo-motivo"
import { MensajeError } from "@/components/panel/campo"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, Input, Label, Select } from "@/components/ui/input"
import { dejarAviso } from "@/lib/aviso"
import { publicaciones, visitas, type Publicacion } from "@/lib/casos"
import { MIN_FOTOS, permisosInmuebles, type Foto } from "@/lib/inmuebles"
import { publicar } from "@/lib/publicar"
import { atiende, configSesiones, horaCorta, nombresDias } from "@/lib/sesiones"
import { useSesion } from "@/lib/session"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { guardarPublicacion } from "@/lib/trazabilidad"

const LLENO = "No pudimos guardar: el navegador no tiene espacio."

/** AAAA-MM-DD en la hora local. */
const hoy = () => new Date().toLocaleDateString("sv-SE")

const fechaLarga = (fecha: string) =>
  new Date(`${fecha}T00:00`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })

export function FotografiasPublicacion({ p }: { p: Publicacion }) {
  const router = useRouter()
  const { usuario, puede } = useSesion()
  const equipo = usuarios.useValor()
  const fotografos = equipo.filter((u) => u.tipos.includes("Fotógrafo"))
  const lista = fotografos.length ? fotografos : equipo

  const [agendando, setAgendando] = useState(false)
  const [fecha, setFecha] = useState(p.sesion?.fecha ?? "")
  const [hora, setHora] = useState(p.sesion?.hora ?? "")
  const [fotografo, setFotografo] = useState(p.sesion?.fotografo ?? "")
  const [error, setError] = useState("")
  const [motivo, setMotivo] = useState("")

  const sesion = p.sesion
  const quien = usuario ? nombreCompleto(usuario) : "Equipo Serrano"
  const config = configSesiones.useValor()
  const elegido =
    fotografo ||
    (lista.some((u) => u.id === config.fotografo)
      ? config.fotografo
      : (lista[0]?.id ?? ""))
  /* Las horas que ese fotógrafo ya tiene ese día no se ofrecen. */
  const ocupadas = publicaciones
    .useValor()
    .filter(
      (x) =>
        x.id !== p.id &&
        x.estado === "Agenda fotos" &&
        x.sesion?.fecha === fecha &&
        x.sesion.fotografo === elegido
    )
    .map((x) => x.sesion!.hora)
  const libres = config.horas.filter((h) => !ocupadas.includes(h))
  /* La cita que ya tiene se conserva aunque haya cambiado el horario. */
  if (
    sesion &&
    fecha === sesion.fecha &&
    elegido === sesion.fotografo &&
    !libres.includes(sesion.hora)
  )
    libres.push(sesion.hora)
  libres.sort()
  const reagenda =
    !!sesion &&
    (fecha !== sesion.fecha ||
      hora !== sesion.hora ||
      elegido !== sesion.fotografo)
  const agendada = p.estado === "Agenda fotos" && !!sesion
  const fotos = sesion?.fotos ?? []
  const proyecto = p.tipo === "Proyecto"
  const crea = proyecto || permisosInmuebles(usuario, puede).crear
  const nombreDe = (id: string) => {
    const u = equipo.find((x) => x.id === id)
    return u ? nombreCompleto(u) : "Sin asignar"
  }

  /** La sesión se ve también en la Agenda. */
  function anotar(evento?: { fecha: string; hora: string }) {
    const id = `FT-${p.id}`
    const resto = visitas.leer().filter((v) => v.id !== id)
    return visitas.guardar(
      evento
        ? [
            ...resto,
            {
              id,
              asesor: p.asesor,
              dia: 0,
              fecha: evento.fecha,
              hora: horaCorta(evento.hora),
              inmueble: p.titulo,
              cliente: p.cliente,
              estado: "Confirmada",
              tipo: "Fotografías",
            },
          ]
        : resto
    )
  }

  function agendar() {
    if (!fecha || fecha < hoy())
      return setError("Elige una fecha de hoy en adelante.")
    if (!atiende(config, fecha) && fecha !== sesion?.fecha)
      return setError(
        `Las sesiones se hacen: ${nombresDias(config.dias)}. Elige otra fecha.`
      )
    if (!libres.includes(hora)) return setError("Elige la hora.")
    if (reagenda && !motivo.trim())
      return setError("Escribe por qué cambias la cita.")
    const guardado =
      anotar({ fecha, hora }) &&
      guardarPublicacion(
        {
          ...p,
          estado: "Agenda fotos",
          sesion: { ...sesion, fecha, hora, fotografo: elegido },
        },
        quien,
        { motivo }
      )
    if (guardado) setMotivo("")
    setError(guardado ? "" : LLENO)
    if (guardado) setAgendando(false)
  }

  function guardarFotos(nuevas: Foto[]) {
    if (!sesion) return
    const guardado = guardarPublicacion(
      {
        ...p,
        sesion: { ...sesion, fotos: nuevas },
      },
      quien
    )
    setError(guardado ? "" : LLENO)
  }

  function terminar(conFotos: boolean) {
    if (conFotos && fotos.length < MIN_FOTOS)
      return setError(`Sube al menos ${MIN_FOTOS} fotos para publicar.`)
    const resultado = publicar(p, quien, conFotos ? fotos : undefined)
    if (!resultado) return setError(LLENO)
    if (!conFotos) anotar()
    const { inmueble, visible } = resultado
    dejarAviso(
      !inmueble || visible
        ? `${p.titulo} quedó publicado.`
        : `${p.titulo} pasó al inventario como Borrador. Completa sus datos para que salga publicado.`
    )
    router.push(inmueble ? `/inmuebles/ficha?id=${inmueble}` : "/publicaciones")
  }

  const formulario = (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field>
          <Label htmlFor="fecha-fotos">Fecha</Label>
          <Input
            id="fecha-fotos"
            type="date"
            min={hoy()}
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </Field>
        <Field>
          <Label htmlFor="hora-fotos">Hora</Label>
          <Select
            id="hora-fotos"
            value={libres.includes(hora) ? hora : ""}
            onChange={(e) => setHora(e.target.value)}
          >
            <option value="">
              {libres.length ? "Elige la hora" : "Sin horarios libres"}
            </option>
            {libres.map((h) => (
              <option key={h} value={h}>
                {horaCorta(h)}
              </option>
            ))}
          </Select>
        </Field>
        <Field>
          <Label htmlFor="fotografo">Fotógrafo</Label>
          <Select
            id="fotografo"
            value={elegido}
            onChange={(e) => setFotografo(e.target.value)}
          >
            {lista.map((u) => (
              <option key={u.id} value={u.id}>
                {nombreCompleto(u)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {reagenda && (
        <CampoMotivo id="motivo-cita" value={motivo} onChange={setMotivo} />
      )}
      <div className="flex flex-wrap gap-2.5">
        <Button onClick={agendar}>Guardar la cita</Button>
        <Button
          variant="outline"
          onClick={() => {
            setAgendando(false)
            setError("")
          }}
        >
          Cancelar
        </Button>
      </div>
    </>
  )

  return (
    <Card className="gap-4 p-5">
      <h2 className="text-[22px]">Fotografías</h2>
      {agendada && !agendando ? (
        <>
          <p>
            Cita el <b>{fechaLarga(sesion.fecha)}</b> a las{" "}
            <b>{horaCorta(sesion.hora)}</b> con {nombreDe(sesion.fotografo)}.
          </p>
          <SubirFotos
            fotos={fotos}
            onChange={guardarFotos}
            titulo="Fotos de la sesión"
            vacio="Sube las fotos cuando se haga la sesión."
          />
          <p className="text-sm text-muted-foreground">
            {fotos.length} de {MIN_FOTOS} fotos mínimas para publicar.
          </p>
          <div className="flex flex-wrap gap-2.5">
            {crea && (
              <Button
                disabled={fotos.length < MIN_FOTOS}
                onClick={() => terminar(true)}
              >
                Publicar con estas fotos
              </Button>
            )}
            <Button variant="outline" onClick={() => setAgendando(true)}>
              Reagendar
            </Button>
            {crea && (
              <Button variant="ghost" onClick={() => terminar(false)}>
                Publicar sin fotografías
              </Button>
            )}
          </div>
        </>
      ) : agendando ? (
        formulario
      ) : (
        <>
          <p className="text-muted-foreground">
            ¿{p.cliente} quiere fotografía profesional? Si no, se publica de una
            vez con las fotos que envió.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Button onClick={() => setAgendando(true)}>
              Agendar fotografías
            </Button>
            {crea && (
              <Button variant="outline" onClick={() => terminar(false)}>
                Publicar sin fotografías
              </Button>
            )}
          </div>
        </>
      )}
      {!crea && (
        <p className="text-muted-foreground">
          Tu tipo de usuario no puede crear inmuebles.
        </p>
      )}
      <MensajeError id="fotos-error">{error}</MensajeError>
    </Card>
  )
}
