export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="jotahtodo">
      <circle cx="32" cy="32" r="32" fill="#fff" />
      <circle cx="26" cy="21" r="9" fill="#FFC107" />
      <circle cx="44" cy="31" r="9" fill="#FF8F00" />
      <circle cx="25" cy="43" r="9" fill="#FF3D00" />
    </svg>
  )
}
