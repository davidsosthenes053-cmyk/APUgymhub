import { colors } from '../../theme'

export default function Logo({ size = 40, showText = true, onDark = false, tagline = false }) {
  const apuColor = onDark ? '#ffffff' : colors.charcoal
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.3 }}>
      <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="APUGymHub logo" style={{ flexShrink: 0 }}>
        <rect width="100" height="100" rx="25" fill={colors.charcoal} />
        {/* dumbbell */}
        <rect x="28" y="44.5" width="44" height="11" rx="3" fill={colors.orange} />
        <rect x="20" y="35" width="10" height="30" rx="3" fill={colors.orange} />
        <rect x="70" y="35" width="10" height="30" rx="3" fill={colors.orange} />
        <rect x="10" y="40" width="9" height="20" rx="3" fill={colors.orange} />
        <rect x="81" y="40" width="9" height="20" rx="3" fill={colors.orange} />
      </svg>
      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
          <span style={{ fontSize: size * 0.62, fontWeight: 800, letterSpacing: -1 }}>
            <span style={{ color: apuColor }}>APU</span><span style={{ color: colors.orange }}>GymHub</span>
          </span>
          {tagline && (
            <span style={{ fontSize: size * 0.2, fontWeight: 600, color: '#a8a8b0', letterSpacing: 2, marginTop: size * 0.14 }}>
              TRAIN · TRACK · THRIVE
            </span>
          )}
        </div>
      )}
    </div>
  )
}