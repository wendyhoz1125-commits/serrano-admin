"use client"

import { useEffect, useState } from "react"

/** La fecha y hora actuales; se actualiza sola. */
export function useAhora(cada = 10_000) {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const reloj = setInterval(() => setAhora(new Date()), cada)
    return () => clearInterval(reloj)
  }, [cada])
  return ahora
}
