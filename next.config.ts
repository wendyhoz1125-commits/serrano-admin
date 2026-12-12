import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Exporta el panel como HTML estático en la carpeta `out` .
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // Oculta el botón "N" de Next.js que aparece abajo a la izquierda mientras se desarrolla.
  devIndicators: false,
}

export default nextConfig
