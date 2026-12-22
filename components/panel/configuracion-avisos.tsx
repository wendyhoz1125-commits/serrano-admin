"use client"

import { useState } from "react"

import { Casilla } from "@/components/panel/campo"
import {
  FormularioConfig,
  Nota,
  useGuardarConfig,
  type Pestana,
} from "@/components/panel/configuracion-partes"
import { Select } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DESTINOS, type Aviso } from "@/lib/configuracion"

const resumen = (a: Aviso) =>
  `${[a.correo && "correo", a.whatsapp && "WhatsApp"].filter(Boolean).join(" y ")} a ${a.destino}`

export function Avisos(p: Pestana) {
  return <Formulario key={JSON.stringify(p.config.avisos)} {...p} />
}

function Formulario({ config, edita, onListo }: Pestana) {
  const antes = config.avisos
  const guardarConfig = useGuardarConfig()
  const [lista, setLista] = useState(antes)
  const poner = (n: number, cambio: Partial<Aviso>) => {
    setLista(lista.map((a, k) => (k === n ? { ...a, ...cambio } : a)))
    onListo("")
  }

  function guardar(motivo: string) {
    const mudo = lista.find((a) => !a.correo && !a.whatsapp)
    if (mudo) return `Elige al menos un canal en «${mudo.evento}».`
    const error = guardarConfig(
      { avisos: lista },
      "Cambió los avisos",
      lista.map((a, n) => [a.evento, resumen(a), resumen(antes[n])]),
      motivo
    )
    if (!error) onListo("Guardamos los avisos.")
    return error
  }

  return (
    <FormularioConfig
      edita={edita}
      cambiado={JSON.stringify(lista) !== JSON.stringify(antes)}
      onGuardar={guardar}
      onDescartar={() => setLista(antes)}
    >
      <Nota>
        Aquí defines a quién avisa la plataforma cuando pasa algo. Los correos
        de acceso (invitación y contraseña) siempre se envían.
      </Nota>
      <Table label="Avisos">
        <TableHeader>
          <TableRow>
            <TableHead>Cuando…</TableHead>
            <TableHead>Canal</TableHead>
            <TableHead>Avisar a</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lista.map((a, n) => (
            <TableRow key={a.evento}>
              <TableCell className="min-w-56 whitespace-normal">
                {a.evento}
              </TableCell>
              <TableCell>
                <div
                  role="group"
                  aria-label={`Canales: ${a.evento}`}
                  className="flex flex-wrap gap-x-5"
                >
                  <Casilla
                    label="Correo"
                    checked={a.correo}
                    disabled={!edita}
                    onChange={(correo) => poner(n, { correo })}
                  />
                  <Casilla
                    label="WhatsApp"
                    checked={a.whatsapp}
                    disabled={!edita}
                    onChange={(whatsapp) => poner(n, { whatsapp })}
                  />
                </div>
              </TableCell>
              <TableCell>
                <Select
                  aria-label={`Avisar a: ${a.evento}`}
                  className="w-64"
                  value={a.destino}
                  disabled={!edita}
                  onChange={(e) => poner(n, { destino: e.target.value })}
                >
                  {DESTINOS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </Select>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </FormularioConfig>
  )
}
