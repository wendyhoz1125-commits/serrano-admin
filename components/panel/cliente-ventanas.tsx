"use client"

/* Las ventanas de un cliente: crear, modificar, registrar una gestión, mover,
   cambiar asesor, vincular un inmueble y borrar. */
import Link from "next/link"
import { useState } from "react"

import { Campo, Casilla, Etiqueta } from "@/components/panel/campo"
import { VentanaConfig } from "@/components/panel/configuracion-partes"
import { Alert } from "@/components/ui/alert"

import { Field, Input, Label, Select } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { ofertas, publicaciones, solicitudes, visitas } from "@/lib/casos"
import {
  borrarCliente,
  cambiarAsesor,
  clientes,
  conMovil,
  crearCliente,
  cuantosDias,
  diasDesde,
  digitos,
  embudos,
  embudosDe,
  enDias,
  enMarcha,
  ETAPAS_CLIENTE,
  guardarCliente,
  INTERESES,
  MOTIVOS_PERDIDA,
  moverCliente,
  nombreCliente,
  ORIGENES,
  paraPasar,
  PASOS,
  permisosClientes,
  RELACIONES,
  RESULTADOS,
  TIPOS_GESTION,
  type Busca,
  type Casos,
  type Cliente,
  type EtapaCliente,
  type Interes,
  type TipoGestion,
} from "@/lib/clientes"
import { conversaciones } from "@/lib/conversaciones"
import {
  asesoresDe,
  inmuebles,
  permisosInmuebles,
  pesos,
  precioDe,
  TIPOS_INMUEBLE,
} from "@/lib/inmuebles"
import { sedes } from "@/lib/sedes"
import { useSesion } from "@/lib/session"
import { partirTelefono, telefonoValido } from "@/lib/telefono"
import { nombreCompleto, usuarios } from "@/lib/usuarios"
import { EMAIL } from "@/lib/validar"

const SIN_ESPACIO = "No pudimos guardar: el navegador no tiene espacio."

export type Cierre = { onListo: (aviso: string) => void; onCerrar: () => void }

export function useCasos(): Casos {
  return {
    ofertas: ofertas.useValor(),
    solicitudes: solicitudes.useValor(),
    visitas: visitas.useValor(),
    publicaciones: publicaciones.useValor(),
    inmuebles: inmuebles.useValor(),
    conversaciones: conversaciones.useValor(),
  }
}

/** Los embudos que la persona con sesión puede usar. */
export function useEmbudos() {
  const { usuario, puede } = useSesion()
  return embudosDe(
    embudos.useValor(),
    usuario,
    sedes.useValor(),
    permisosClientes(usuario, puede).embudos
  )
}

function Lista({
  id,
  label,
  valor,
  opciones,
  onChange,
}: {
  id: string
  label: string
  valor: string
  opciones: readonly (string | readonly [string, string])[]
  onChange: (v: string) => void
}) {
  return (
    <Field>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      <Select id={id} value={valor} onChange={(e) => onChange(e.target.value)}>
        {opciones.map((o) => {
          const [v, texto] = typeof o === "string" ? [o, o] : o
          return (
            <option key={v} value={v}>
              {texto}
            </option>
          )
        })}
      </Select>
    </Field>
  )
}

function Texto({
  id,
  label,
  valor,
  onChange,
}: {
  id: string
  label: string
  valor: string
  onChange: (v: string) => void
}) {
  return (
    <Field>
      <Label htmlFor={id}>
        <Etiqueta texto={label} />
      </Label>
      <Textarea
        id={id}
        rows={2}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  )
}

const Par = ({ children }: { children: React.ReactNode }) => (
  <div className="grid gap-4 sm:grid-cols-2">{children}</div>
)

/** Crear y modificar usan el mismo formulario. */
export function ClienteFormulario({
  c,
  onListo,
  onCerrar,
}: Omit<Cierre, "onListo"> & {
  c?: Cliente
  onListo: (aviso: string, id: string) => void
}) {
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosClientes(yo, puede)
  const equipo = usuarios.useValor()
  const lista = clientes.useValor()
  const propios = useEmbudos()
  const partes = partirTelefono(c?.movil)
  const [indicativo, setIndicativo] = useState(partes.codigo)
  const [d, setD] = useState({
    nombre: c?.nombre ?? "",
    apellidos: c?.apellidos ?? "",
    numero: partes.numero,
    correo: c?.correo ?? "",
    ciudad: c?.ciudad ?? "",
    interes: c?.interes ?? INTERESES[0],
    origen: c?.origen ?? "Llamada directa",
    embudo: propios[0]?.id ?? "",
    asesor: asesoresDe(equipo).some((u) => u.id === yo?.id)
      ? (yo?.id ?? "")
      : "",
    nota: "",
  })
  const poner =
    <K extends keyof typeof d>(k: K) =>
    (v: string) =>
      setD((x) => ({ ...x, [k]: v }))
  const escribir =
    (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement>) =>
      poner(k)(e.target.value)

  const movil = `${indicativo} ${d.numero.trim()}`
  const igual = digitos(d.numero) ? conMovil(lista, movil, c?.id) : undefined
  const loAtiende = equipo.find((u) => u.id === igual?.asesor)

  function guardar(motivo: string) {
    const datos = {
      nombre: d.nombre.trim(),
      apellidos: d.apellidos.trim(),
      movil,
      correo: d.correo.trim() || undefined,
      ciudad: d.ciudad.trim() || undefined,
      interes: d.interes as Interes,
      origen: d.origen,
    }
    if (datos.nombre.length < 2) return "Escribe el nombre."
    if (!telefonoValido(indicativo, d.numero))
      return indicativo === "+57"
        ? "El celular debe tener 10 números."
        : "Revisa el celular."
    if (datos.correo && !EMAIL.test(datos.correo))
      return "Escribe un correo válido, por ejemplo nombre@correo.com."
    if (igual) return "Ya hay un cliente con este celular."

    if (!c) {
      const nuevo = crearCliente({
        ...datos,
        embudo: d.embudo || "clientes",
        asesor: permisos.elegirAsesor ? d.asesor : (yo?.id ?? ""),
        busca: { nota: d.nota.trim() || undefined },
      })
      if (!nuevo) return SIN_ESPACIO
      return onListo(`Creamos a ${nombreCliente(nuevo)}.`, nuevo.id)
    }
    const campos = [
      ["Nombre", nombreCliente(c), nombreCliente(datos)],
      ["Celular", c.movil, datos.movil],
      ["Correo", c.correo, datos.correo],
      ["Ciudad", c.ciudad, datos.ciudad],
      ["Interés", c.interes, datos.interes],
      ["Origen", c.origen, datos.origen],
    ].filter(([, antes, despues]) => antes !== despues)
    if (!campos.length) return "No has cambiado nada."
    const listo = guardarCliente(
      c,
      datos,
      campos.map(([campo, antes, despues]) => ({
        texto: "Modificó los datos",
        campo,
        antes,
        despues: despues ?? "Sin dato",
        motivo: motivo.trim(),
      }))
    )
    if (!listo) return SIN_ESPACIO
    onListo("Guardamos los datos.", c.id)
  }

  return (
    <VentanaConfig
      titulo={c ? "Modificar cliente" : "Nuevo cliente"}
      descripcion={
        c
          ? "Las ofertas, visitas y solicitudes siguen unidas a esta persona."
          : "Queda en la etapa Nuevo."
      }
      boton={c ? "Guardar cambios" : "Crear cliente"}
      sinMotivo={!c}
      onGuardar={(m) => guardar(m) ?? undefined}
      onCerrar={onCerrar}
    >
      <Par>
        <Campo
          id="c-nombre"
          label="Nombre"
          value={d.nombre}
          onChange={escribir("nombre")}
        />
        <Campo
          id="c-apellidos"
          label="Apellidos (opcional)"
          value={d.apellidos}
          onChange={escribir("apellidos")}
        />
      </Par>
      <Campo
        id="c-movil"
        label="Celular"
        type="tel"
        indicativo={indicativo}
        onIndicativo={setIndicativo}
        value={d.numero}
        onChange={escribir("numero")}
      />
      {igual && (
        <Alert variant="info">
          Ya hay un cliente con este celular: <b>{nombreCliente(igual)}</b>,{" "}
          {loAtiende
            ? `lo atiende ${nombreCompleto(loAtiende)}.`
            : "sin asesor asignado."}{" "}
          {permisos.ver(igual) && (
            <Link
              href={`/clientes/ficha?id=${igual.id}`}
              onClick={onCerrar}
              className="font-semibold underline underline-offset-4"
            >
              Abrir su ficha
            </Link>
          )}
        </Alert>
      )}
      <Campo
        id="c-correo"
        label="Correo (opcional)"
        type="email"
        placeholder="nombre@correo.com"
        value={d.correo}
        onChange={escribir("correo")}
      />
      {c && (
        <Campo
          id="c-ciudad"
          label="Ciudad (opcional)"
          value={d.ciudad}
          onChange={escribir("ciudad")}
        />
      )}
      <Par>
        <Lista
          id="c-interes"
          label="Interés"
          valor={d.interes}
          opciones={INTERESES}
          onChange={poner("interes")}
        />
        <Lista
          id="c-origen"
          label="Origen"
          valor={d.origen}
          opciones={ORIGENES}
          onChange={poner("origen")}
        />
      </Par>
      {!c && (
        <>
          <Par>
            <Lista
              id="c-embudo"
              label="Embudo"
              valor={d.embudo}
              opciones={propios.map((e) => [e.id, e.nombre] as const)}
              onChange={poner("embudo")}
            />
            {permisos.elegirAsesor && (
              <Lista
                id="c-asesor"
                label="Asesor"
                valor={d.asesor}
                opciones={[
                  ["", "Sin asignar"],
                  ...asesoresDe(equipo).map(
                    (u) => [u.id, nombreCompleto(u)] as const
                  ),
                ]}
                onChange={poner("asesor")}
              />
            )}
          </Par>
          <Texto
            id="c-busca"
            label="Qué busca (opcional)"
            valor={d.nota}
            onChange={poner("nota")}
          />
        </>
      )}
    </VentanaConfig>
  )
}

const CUALQUIERA = "Sin dato"

export function QueBusca({ c, onListo, onCerrar }: { c: Cliente } & Cierre) {
  const [d, setD] = useState({
    tipo: c.busca.tipo ?? CUALQUIERA,
    zona: c.busca.zona ?? "",
    alcobas: c.busca.alcobas ?? CUALQUIERA,
    presupuesto: c.busca.presupuesto ? String(c.busca.presupuesto) : "",
    pago: c.busca.pago ?? CUALQUIERA,
    nota: c.busca.nota ?? "",
  })
  const poner = (k: keyof typeof d) => (v: string) =>
    setD((x) => ({ ...x, [k]: v }))
  const valor = (v: string) =>
    (v === CUALQUIERA ? undefined : v.trim()) || undefined

  return (
    <VentanaConfig
      titulo="Qué busca"
      descripcion={`Para proponerle inmuebles a ${nombreCliente(c)}.`}
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        const busca: Busca = {
          tipo: valor(d.tipo),
          zona: valor(d.zona),
          alcobas: valor(d.alcobas),
          presupuesto: Number(digitos(d.presupuesto)) || undefined,
          pago: valor(d.pago),
          nota: valor(d.nota),
        }
        const plata = (n?: number) => (n ? pesos(n) : undefined)
        const campos = (
          [
            ["Tipo", c.busca.tipo, busca.tipo],
            ["Zona", c.busca.zona, busca.zona],
            ["Alcobas", c.busca.alcobas, busca.alcobas],
            [
              "Presupuesto",
              plata(c.busca.presupuesto),
              plata(busca.presupuesto),
            ],
            ["Forma de pago", c.busca.pago, busca.pago],
            ["Nota", c.busca.nota, busca.nota],
          ] as const
        ).filter(([, antes, despues]) => antes !== despues)
        if (!campos.length) return "No has cambiado nada."
        const listo = guardarCliente(
          c,
          { busca },
          campos.map(([campo, antes, despues]) => ({
            texto: "Cambió lo que busca",
            campo,
            antes,
            despues: despues ?? CUALQUIERA,
            motivo: motivo.trim(),
          }))
        )
        if (!listo) return SIN_ESPACIO
        onListo("Guardamos lo que busca.")
      }}
    >
      <Par>
        <Lista
          id="b-tipo"
          label="Tipo"
          valor={d.tipo}
          opciones={[CUALQUIERA, ...TIPOS_INMUEBLE]}
          onChange={poner("tipo")}
        />
        <Lista
          id="b-alcobas"
          label="Alcobas"
          valor={d.alcobas}
          opciones={[CUALQUIERA, "1 o más", "2 o más", "3 o más", "4 o más"]}
          onChange={poner("alcobas")}
        />
      </Par>
      <Campo
        id="b-zona"
        label="Zona (opcional)"
        value={d.zona}
        onChange={(e) => poner("zona")(e.target.value)}
      />
      <Par>
        <Campo
          id="b-presupuesto"
          label="Presupuesto máximo (opcional)"
          inputMode="numeric"
          value={
            d.presupuesto
              ? Number(digitos(d.presupuesto)).toLocaleString("es-CO")
              : ""
          }
          onChange={(e) => poner("presupuesto")(digitos(e.target.value))}
        />
        <Lista
          id="b-pago"
          label="Forma de pago"
          valor={d.pago}
          opciones={[
            CUALQUIERA,
            "De contado",
            "Con crédito",
            "Crédito y recursos propios",
          ]}
          onChange={poner("pago")}
        />
      </Par>
      <Texto
        id="b-nota"
        label="Nota (opcional)"
        valor={d.nota}
        onChange={poner("nota")}
      />
    </VentanaConfig>
  )
}

/** `cumple`: se registra lo que estaba programado y deja de estar pendiente. */
export function RegistrarGestion({
  c,
  cumple,
  onListo,
  onCerrar,
}: { c: Cliente; cumple?: boolean } & Cierre) {
  const { usuario: yo } = useSesion()
  const pendiente = cumple ? c.siguiente : undefined
  const [tipo, setTipo] = useState<TipoGestion>(
    pendiente ? (PASOS[pendiente.tipo] ?? "Llamada") : "Llamada"
  )
  const [resultado, setResultado] = useState(RESULTADOS[0])
  const [texto, setTexto] = useState("")
  const [programar, setProgramar] = useState(false)
  const [paso, setPaso] = useState("Llamar")
  const [fecha, setFecha] = useState(() => enDias(1))
  const [hora, setHora] = useState("10:00")
  const nota = tipo === "Nota interna"

  return (
    <VentanaConfig
      titulo={pendiente ? "Marcar hecho" : "Registrar gestión"}
      descripcion={
        pendiente
          ? `${pendiente.texto}. Cuenta cómo te fue.`
          : `Queda en el historial de ${nombreCliente(c)}.`
      }
      boton="Guardar gestión"
      sinMotivo
      onCerrar={onCerrar}
      onGuardar={() => {
        if (!texto.trim()) return "Escribe qué pasó."
        if (programar && (!fecha || !hora))
          return "Elige la fecha y la hora del siguiente paso."
        if (programar && new Date(`${fecha}T${hora}`) < new Date())
          return "La fecha del siguiente paso ya pasó."
        const listo = guardarCliente(c, {
          gestiones: [
            ...c.gestiones,
            {
              fecha: new Date().toISOString(),
              quien: yo ? nombreCompleto(yo) : "Equipo Serrano",
              tipo,
              resultado: nota ? undefined : resultado,
              texto: texto.trim(),
            },
          ],
          siguiente: programar
            ? {
                tipo: paso,
                texto: `${paso} a ${nombreCliente(c)}`
                  .replace("Visita a", "Visita con")
                  .replace("Reunión a", "Reunión con"),
                fecha,
                hora,
                asesor: c.asesor || (yo?.id ?? ""),
              }
            : cumple
              ? undefined
              : c.siguiente,
        })
        if (!listo) return SIN_ESPACIO
        onListo("Guardamos la gestión.")
      }}
    >
      <Par>
        <Lista
          id="g-tipo"
          label="Tipo"
          valor={tipo}
          opciones={TIPOS_GESTION}
          onChange={(v) => setTipo(v as TipoGestion)}
        />
        {!nota && (
          <Lista
            id="g-resultado"
            label="Resultado"
            valor={resultado}
            opciones={RESULTADOS}
            onChange={setResultado}
          />
        )}
      </Par>
      <Texto id="g-texto" label="Qué pasó" valor={texto} onChange={setTexto} />
      <Casilla
        label="Programar el siguiente paso"
        ayuda={
          c.siguiente && !cumple
            ? "Reemplaza el que ya está programado."
            : undefined
        }
        checked={programar}
        onChange={setProgramar}
      />
      {programar && (
        <>
          <Lista
            id="g-paso"
            label="Qué hay que hacer"
            valor={paso}
            opciones={Object.keys(PASOS)}
            onChange={setPaso}
          />
          <FechaHora
            fecha={fecha}
            hora={hora}
            onFecha={setFecha}
            onHora={setHora}
          />
        </>
      )}
    </VentanaConfig>
  )
}

function FechaHora({
  fecha,
  hora,
  onFecha,
  onHora,
}: {
  fecha: string
  hora: string
  onFecha: (v: string) => void
  onHora: (v: string) => void
}) {
  return (
    <Par>
      <Campo
        id="g-fecha"
        label="Fecha"
        type="date"
        min={enDias()}
        value={fecha}
        onChange={(e) => onFecha(e.target.value)}
      />
      <Campo
        id="g-hora"
        label="Hora"
        type="time"
        value={hora}
        onChange={(e) => onHora(e.target.value)}
      />
    </Par>
  )
}

export function CambiarFecha({
  c,
  onListo,
  onCerrar,
}: { c: Cliente } & Cierre) {
  const [fecha, setFecha] = useState(c.siguiente?.fecha ?? enDias(1))
  const [hora, setHora] = useState(c.siguiente?.hora ?? "10:00")
  return (
    <VentanaConfig
      titulo="Cambiar fecha"
      descripcion={`${c.siguiente?.texto}.`}
      sinMotivo
      onCerrar={onCerrar}
      onGuardar={() => {
        if (!fecha || !hora) return "Elige la fecha y la hora."
        if (new Date(`${fecha}T${hora}`) < new Date())
          return "Esa fecha ya pasó."
        if (!c.siguiente) return
        if (!guardarCliente(c, { siguiente: { ...c.siguiente, fecha, hora } }))
          return SIN_ESPACIO
        onListo("Cambiamos la fecha del siguiente paso.")
      }}
    >
      <FechaHora
        fecha={fecha}
        hora={hora}
        onFecha={setFecha}
        onHora={setHora}
      />
    </VentanaConfig>
  )
}

export function MoverEtapa({
  c,
  hacia,
  onListo,
  onCerrar,
}: { c: Cliente; hacia?: EtapaCliente } & Cierre) {
  const propios = useEmbudos()
  const todos = embudos.useValor()
  /* El suyo siempre está, aunque esta persona no vea ese embudo. */
  const opciones = todos.filter(
    (e) => e.id === c.embudo || propios.some((p) => p.id === e.id)
  )
  const [embudo, setEmbudo] = useState(c.embudo)
  const [etapa, setEtapa] = useState<EtapaCliente>(hacia ?? c.etapa)
  const [perdida, setPerdida] = useState(MOTIVOS_PERDIDA[0])
  const [nota, setNota] = useState("")
  const dias = diasDesde(c.enEtapa)

  return (
    <VentanaConfig
      titulo="Mover de etapa"
      descripcion={`${nombreCliente(c)} está en ${c.etapa} desde ${dias > 0 ? `hace ${cuantosDias(dias)}` : "hoy"}.`}
      boton="Mover"
      sinMotivo
      onCerrar={onCerrar}
      onGuardar={() => {
        const elegido = todos.find((e) => e.id === embudo)
        if (!elegido) return "Elige un embudo."
        if (etapa === c.etapa && embudo === c.embudo)
          return "Elige otra etapa u otro embudo."
        if (etapa === "Perdido" && perdida === "Otro" && !nota.trim())
          return "Escribe en la nota por qué se perdió."
        const listo = moverCliente(c, {
          etapa,
          embudo: elegido,
          perdida: etapa === "Perdido" ? perdida : undefined,
          nota,
        })
        if (!listo) return SIN_ESPACIO
        onListo(
          etapa === c.etapa
            ? `${nombreCliente(c)} pasó al embudo ${elegido.nombre}.`
            : `${nombreCliente(c)} pasó a ${etapa}.`
        )
      }}
    >
      <Lista
        id="m-embudo"
        label="Embudo"
        valor={embudo}
        opciones={opciones.map((e) => [e.id, e.nombre] as const)}
        onChange={setEmbudo}
      />
      <Lista
        id="m-etapa"
        label="Nueva etapa"
        valor={etapa}
        opciones={ETAPAS_CLIENTE}
        onChange={(v) => setEtapa(v as EtapaCliente)}
      />
      {etapa === "Perdido" && (
        <Lista
          id="m-perdida"
          label="Motivo de la pérdida"
          valor={perdida}
          opciones={MOTIVOS_PERDIDA}
          onChange={setPerdida}
        />
      )}
      <Texto
        id="m-nota"
        label={
          etapa === "Perdido" && perdida === "Otro" ? "Nota" : "Nota (opcional)"
        }
        valor={nota}
        onChange={setNota}
      />
    </VentanaConfig>
  )
}

export function CambiarAsesor({
  c,
  de,
  onListo,
  onCerrar,
}: { c: Cliente; de: Casos } & Cierre) {
  const equipo = usuarios.useValor()
  const hoy = equipo.find((u) => u.id === c.asesor)
  const opciones = asesoresDe(equipo).filter((u) => u.id !== c.asesor)
  const [elegido, setElegido] = useState(opciones[0]?.id ?? "")
  const [agenda, setAgenda] = useState(true)
  const [casos, setCasos] = useState(true)
  const suyo = paraPasar(c, de)
  const enAgenda = suyo.visitas.length + (c.siguiente ? 1 : 0)
  const abiertos =
    suyo.ofertas.length + suyo.solicitudes.length + suyo.conversaciones.length

  return (
    <VentanaConfig
      titulo="Cambiar asesor"
      descripcion={
        hoy ? `Hoy atiende ${nombreCompleto(hoy)}.` : "Hoy nadie lo atiende."
      }
      boton="Cambiar asesor"
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        const nuevo = opciones.find((u) => u.id === elegido)
        if (!nuevo) return "No hay otra persona activa que pueda atenderlo."
        if (!cambiarAsesor(c, nuevo, de, { agenda, casos }, motivo.trim()))
          return SIN_ESPACIO
        onListo(
          `Ahora atiende ${nombreCompleto(nuevo)}. (Modo de prueba: no se envían avisos.)`
        )
      }}
    >
      <Lista
        id="a-asesor"
        label="Nueva persona asignada"
        valor={elegido}
        opciones={opciones.map((u) => [u.id, nombreCompleto(u)] as const)}
        onChange={setElegido}
      />
      {enAgenda > 0 && (
        <Casilla
          label={`Pasar el siguiente paso y las visitas agendadas (${enAgenda})`}
          checked={agenda}
          onChange={setAgenda}
        />
      )}
      {abiertos > 0 && (
        <Casilla
          label={`Pasar las ofertas, solicitudes y conversaciones abiertas (${abiertos})`}
          checked={casos}
          onChange={setCasos}
        />
      )}
      <Alert variant="info">La persona asignada recibe un aviso.</Alert>
    </VentanaConfig>
  )
}

export function VincularInmueble({
  c,
  yaTiene,
  onListo,
  onCerrar,
}: { c: Cliente; yaTiene: (string | undefined)[] } & Cierre) {
  const { usuario: yo, puede } = useSesion()
  const permisos = permisosInmuebles(yo, puede)
  const lista = inmuebles.useValor()
  const [buscar, setBuscar] = useState("")
  const [elegido, setElegido] = useState("")
  const [relacion, setRelacion] = useState(RELACIONES[0])
  const buscado = buscar.trim().toLowerCase()
  const visibles = lista
    .filter(
      (i) =>
        permisos.ver(i) &&
        !yaTiene.includes(i.id) &&
        `${i.id} ${i.titulo} ${i.direccion}`.toLowerCase().includes(buscado)
    )
    .slice(0, 5)

  return (
    <VentanaConfig
      titulo="Vincular un inmueble"
      descripcion={`Para saber qué le interesa a ${nombreCliente(c)}.`}
      boton="Vincular"
      sinMotivo
      onCerrar={onCerrar}
      onGuardar={() => {
        const i = visibles.find((x) => x.id === elegido)
        if (!i) return "Elige un inmueble."
        const listo = guardarCliente(
          c,
          { vinculos: [...c.vinculos, { inmueble: i.id, relacion }] },
          [
            {
              texto: "Vinculó un inmueble",
              campo: relacion,
              despues: `${i.id} · ${i.titulo}`,
            },
          ]
        )
        if (!listo) return SIN_ESPACIO
        onListo(`Vinculamos ${i.titulo}.`)
      }}
    >
      <Input
        type="search"
        aria-label="Buscar inmueble"
        placeholder="Buscar por código, título o dirección"
        value={buscar}
        onChange={(e) => setBuscar(e.target.value)}
      />
      <RadioGroup
        aria-label="Inmueble"
        className="gap-0"
        value={elegido}
        onValueChange={(v) => setElegido(v as string)}
      >
        {visibles.map((i) => (
          <label
            key={i.id}
            className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-border py-2 text-sm last:border-0"
          >
            <RadioGroupItem value={i.id} />
            <span className="flex flex-col">
              <b>{i.titulo}</b>
              <span className="text-muted-foreground">
                {i.id} · {precioDe(i)}
              </span>
            </span>
          </label>
        ))}
        {!visibles.length && (
          <p className="text-sm text-muted-foreground">
            No encontramos inmuebles con esa búsqueda.
          </p>
        )}
      </RadioGroup>
      <Lista
        id="v-relacion"
        label="Relación"
        valor={relacion}
        opciones={RELACIONES}
        onChange={setRelacion}
      />
    </VentanaConfig>
  )
}

export function QuitarVinculo({
  c,
  inmueble,
  titulo,
  onListo,
  onCerrar,
}: { c: Cliente; inmueble: string; titulo: string } & Cierre) {
  return (
    <VentanaConfig
      titulo="Quitar el vínculo"
      descripcion={`${titulo} deja de aparecer en la ficha de ${nombreCliente(c)}.`}
      boton="Quitar"
      borrar
      onCerrar={onCerrar}
      onGuardar={(motivo) => {
        const listo = guardarCliente(
          c,
          { vinculos: c.vinculos.filter((v) => v.inmueble !== inmueble) },
          [
            {
              texto: "Quitó un inmueble",
              campo: "Inmueble",
              despues: `${inmueble} · ${titulo}`,
              motivo: motivo.trim(),
            },
          ]
        )
        if (!listo) return SIN_ESPACIO
        onListo(`Quitamos ${titulo}.`)
      }}
    />
  )
}

export function BorrarCliente({
  c,
  de,
  onListo,
  onCerrar,
}: { c: Cliente; de: Casos } & Cierre) {
  const activos = enMarcha(de)
  return (
    <VentanaConfig
      titulo={`Borrar a ${nombreCliente(c)}`}
      descripcion={
        activos
          ? "Todavía tiene inmuebles, ofertas, solicitudes, visitas o conversaciones en marcha. Ciérralos antes de borrar, o muévelo a Perdido."
          : "Se borran sus datos y su historial. No se puede deshacer."
      }
      boton="Borrar"
      borrar
      sinMotivo
      onCerrar={onCerrar}
      onGuardar={() => {
        if (activos) return "No se puede borrar todavía."
        if (!borrarCliente(c.id)) return SIN_ESPACIO
        onListo(`Borramos a ${nombreCliente(c)}.`)
      }}
    />
  )
}

export type Ventana =
  | "nuevo"
  | "modificar"
  | "busca"
  | "gestion"
  | "hecho"
  | "fecha"
  | "mover"
  | "asesor"
  | "vincular"
  | "borrar"
