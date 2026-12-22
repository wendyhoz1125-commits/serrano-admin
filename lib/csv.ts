/** Texto CSV para hojas de cálculo en español (separado por «;»). */
export function aCsv(filas: (string | number)[][]) {
  /* Lo que empiece como fórmula se escribe como texto. */
  const celda = (v: string | number) => {
    const texto = String(v)
    return `"${(/^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto).replaceAll('"', '""')}"`
  }
  return filas.map((linea) => linea.map(celda).join(";")).join("\r\n")
}

export function descargarCsv(nombre: string, texto: string) {
  const enlace = document.createElement("a")
  enlace.href = URL.createObjectURL(
    /* La marca inicial hace que Excel lea bien las tildes. */
    new Blob(["\uFEFF", texto], { type: "text/csv;charset=utf-8" })
  )
  enlace.download = `${nombre}.csv`
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000)
}
