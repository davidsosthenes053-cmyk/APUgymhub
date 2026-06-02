export const colors = {
  charcoal: '#1a1a1d',
  charcoalDark: '#141417',
  charcoalLight: '#26262b',
  orange: '#ff5a1f',
  orangeDark: '#e64a12',
  orangeSoft: '#fff1ea',
  bg: '#faf9f7',
  card: '#ffffff',
  text: '#1a1a1d',
  textMuted: '#7a7a82',
  textFaint: '#a8a8b0',
  border: '#ececec',
  green: '#16a34a', greenSoft: '#f0fdf4',
  amber: '#f59e0b', amberSoft: '#fff8e1',
  red: '#dc2626', redSoft: '#fff0f0',
  blue: '#3b82f6',
}

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 }
export const shadow = {
  sm: '0 1px 3px rgba(0,0,0,0.06)',
  md: '0 2px 12px rgba(0,0,0,0.07)',
  lg: '0 12px 40px rgba(0,0,0,0.16)',
}

export const card = { background: colors.card, borderRadius: radius.lg, padding: '22px 24px', boxShadow: shadow.md }
export const btnPrimary = { background: colors.orange, color: '#fff', border: 'none', borderRadius: radius.md, fontWeight: 700, fontSize: 15, padding: '12px 20px', cursor: 'pointer' }
export const btnDark = { ...btnPrimary, background: colors.charcoal }
export const btnGhost = { background: '#fff', color: colors.text, border: `1px solid ${colors.border}`, borderRadius: radius.md, fontWeight: 700, fontSize: 14, padding: '11px 18px', cursor: 'pointer' }
export const input = { width: '100%', padding: '12px 14px', borderRadius: radius.md, border: `1px solid ${colors.border}`, fontSize: 14, boxSizing: 'border-box', outline: 'none', background: '#fff' }