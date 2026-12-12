export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Errores de una contraseña nueva y su repetición (vacío si todo está bien). */
export function revisarClaveNueva(clave: string, repetida: string) {
  const errores: { clave?: string; repetida?: string } = {}
  if (clave.length < 8 || !/\p{L}/u.test(clave) || !/\d/.test(clave))
    errores.clave = "Usa mínimo 8 caracteres, con letras y números."
  if (!repetida) errores.repetida = "Escribe otra vez la contraseña."
  else if (repetida !== clave)
    errores.repetida = "Las contraseñas no coinciden."
  return errores
}
