/** «+57 300 555 0101» → indicativo y número. */
export function partirTelefono(telefono = "") {
  const m = telefono.match(/^(\+\d+)\s*(.*)$/)
  return m
    ? { codigo: m[1], numero: m[2] }
    : { codigo: "+57", numero: telefono }
}

/** En Colombia son 10 dígitos; en otros países, entre 7 y 15. */
export function telefonoValido(codigo: string, numero: string) {
  if (/[^\d\s()-]/.test(numero)) return false
  const n = numero.replace(/\D/g, "").length
  return codigo === "+57" ? n === 10 : n >= 7 && n <= 15
}
