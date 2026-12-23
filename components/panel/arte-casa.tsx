/** Ilustración de la casa: bienvenida del recorrido (sobre fondo oscuro). */
export function ArteCasa({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      width="380"
      height="230"
      viewBox="0 0 380 230"
      fill="none"
      stroke="#FFFFFF"
      strokeOpacity=".38"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path pathLength={1} d="M20 214h340" />
      <path pathLength={1} d="M96 214V108l94-70 94 70v106" />
      <path pathLength={1} d="M80 112L190 28l110 84" />
      <rect pathLength={1} x="164" y="146" width="52" height="68" rx="4" />
      <rect pathLength={1} x="116" y="124" width="34" height="34" rx="3" />
      <rect pathLength={1} x="230" y="124" width="34" height="34" rx="3" />
      <path pathLength={1} d="M316 214v-52" />
      <circle pathLength={1} cx="316" cy="136" r="30" />
      <path pathLength={1} d="M52 214v-34" />
      <circle pathLength={1} cx="52" cy="160" r="20" />
      <circle pathLength={1} cx="330" cy="40" r="16" strokeOpacity=".25" />
      <path pathLength={1} d="M60 60h46M72 76h26" strokeOpacity=".25" />
    </svg>
  )
}
