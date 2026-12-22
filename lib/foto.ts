/** Revisa la foto elegida y la reduce a un cuadrado pequeño para guardarla
    en el navegador. */
export async function leerFoto(
  archivo: File
): Promise<{ foto?: string; error?: string }> {
  if (
    !["image/jpeg", "image/png"].includes(archivo.type) ||
    archivo.size > 5 * 1024 ** 2
  )
    return { error: "Elige una imagen JPG o PNG de hasta 5 MB." }
  try {
    const imagen = await createImageBitmap(archivo)
    const lado = Math.min(imagen.width, imagen.height)
    const lienzo = document.createElement("canvas")
    lienzo.width = lienzo.height = 128
    lienzo
      .getContext("2d")!
      .drawImage(
        imagen,
        (imagen.width - lado) / 2,
        (imagen.height - lado) / 2,
        lado,
        lado,
        0,
        0,
        128,
        128
      )
    return { foto: lienzo.toDataURL("image/jpeg", 0.85) }
  } catch {
    return { error: "No pudimos leer esa imagen." }
  }
}

/** Revisa una foto de inmueble, la reduce para guardarla en el navegador y
    marca las que se ven oscuras. */
export async function leerFotoInmueble(
  archivo: File
): Promise<{ src?: string; revisar?: string; error?: string }> {
  if (
    !["image/jpeg", "image/png"].includes(archivo.type) ||
    archivo.size > 10 * 1024 ** 2
  )
    return { error: `${archivo.name}: usa JPG o PNG de hasta 10 MB.` }
  try {
    const imagen = await createImageBitmap(archivo)
    const escala = Math.min(1, 960 / Math.max(imagen.width, imagen.height))
    const lienzo = document.createElement("canvas")
    lienzo.width = Math.max(1, Math.round(imagen.width * escala))
    lienzo.height = Math.max(1, Math.round(imagen.height * escala))
    lienzo
      .getContext("2d")!
      .drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    return {
      src: lienzo.toDataURL("image/jpeg", 0.72),
      revisar: brillo(lienzo) < 60 ? "Se ve oscura" : undefined,
    }
  } catch {
    return { error: `${archivo.name}: no pudimos leer esa imagen.` }
  }
}

/** Revisa una foto del sitio: exige la medida mínima y la reduce a 1920 px. */
export async function leerFotoSitio(
  archivo: File,
  ancho: number,
  alto: number
): Promise<{ src?: string; error?: string }> {
  if (
    !["image/jpeg", "image/png"].includes(archivo.type) ||
    archivo.size > 10 * 1024 ** 2
  )
    return { error: "Elige una imagen JPG o PNG de hasta 10 MB." }
  try {
    const imagen = await createImageBitmap(archivo)
    if (imagen.width < ancho || imagen.height < alto)
      return {
        error: `Esa foto mide ${imagen.width} × ${imagen.height} px. Debe medir mínimo ${ancho} × ${alto} px.`,
      }
    const escala = Math.min(1, 1920 / imagen.width)
    const lienzo = document.createElement("canvas")
    lienzo.width = Math.round(imagen.width * escala)
    lienzo.height = Math.round(imagen.height * escala)
    lienzo
      .getContext("2d")!
      .drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    return { src: lienzo.toDataURL("image/jpeg", 0.75) }
  } catch {
    return { error: "No pudimos leer esa imagen." }
  }
}

/** Claridad media de 0 (negro) a 255 (blanco). */
function brillo(origen: HTMLCanvasElement) {
  const muestra = document.createElement("canvas")
  muestra.width = muestra.height = 16
  const c = muestra.getContext("2d")!
  c.drawImage(origen, 0, 0, 16, 16)
  const { data } = c.getImageData(0, 0, 16, 16)
  let suma = 0
  for (let n = 0; n < data.length; n += 4)
    suma += 0.299 * data[n] + 0.587 * data[n + 1] + 0.114 * data[n + 2]
  return suma / (data.length / 4)
}
