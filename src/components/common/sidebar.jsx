import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useIsMobile } from '../../lib/useIsMobile'
import { colors, shadow } from '../../theme'
import Logo from './Logo'

const LINKS = [
  { label: 'Dashboard', path: '/dashboard', icon: '🏠' },
  { label: 'Book Session', path: '/booking', icon: '📅' },
  { label: 'Tracker', path: '/tracker', icon: '💪' },
  { label: 'Programs', path: '/programs', icon: '📋' },
  { label: 'Announcements', path: '/announcements', icon: '📢' },
  { label: 'Merchandise', path: '/merchandise', icon: '🛍️' },
  { label: 'Feedback', path: '/feedback', icon: '💬' },
  { label: 'Help & AI', path: '/help', icon: '🤖' },
  { label: 'Profile', path: '/profile', icon: '👤' },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { profile, tier } = useAuth()
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)

  useEffect(() => { setOpen(false) }, [location.pathname])

  const tierColors = { free: '#9a9aa2', premium: colors.orange, elite: '#f5a623' }
  const tierColor = tierColors[tier] ?? '#9a9aa2'
  const initials = profile?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() ?? 'U'

  const NavButtons = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {LINKS.map(link => {
        const active = location.pathname === link.path
        return (
          <button key={link.path} onClick={() => navigate(link.path)}
            onMouseEnter={e => { if (!active) e.currentTarget.style.background = colors.charcoalLight }}
            onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent' }}
            style={{
              background: active ? colors.orange : 'transparent',
              color: active ? '#fff' : '#b8b8c0',
              border: 'none', padding: '12px 14px', borderRadius: 10,
              textAlign: 'left', cursor: 'pointer', fontWeight: active ? 700 : 600,
              fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 12,
              transition: 'all 0.15s', width: '100%',
            }}>
            <span style={{ fontSize: 17 }}>{link.icon}</span>{link.label}
          </button>
        )
      })}
    </div>
  )

  const UserFooter = () => (
    <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: `1px solid ${colors.charcoalLight}`, display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', background: tierColor + '33', color: tierColor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
        {initials}
      </div>
      <div style={{ overflow: 'hidden' }}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {profile?.full_name?.split(' ')[0] ?? 'Member'}
        </p>
        <p style={{ margin: 0, fontSize: 11, color: tierColor, textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.5 }}>{tier}</p>
      </div>
    </div>
  )

  

  // ── DESKTOP ──
  if (!isMobile) {
    return (
      <div style={{
        width: 240, position: 'fixed', left: 0, top: 0, bottom: 0,
        background: colors.charcoal, color: '#fff',
        display: 'flex', flexDirection: 'column', padding: '24px 16px', zIndex: 100,
      }}>
       <div style={{ marginBottom: 28 }}><Logo size={28} onDark /></div>
        <NavButtons />
        <UserFooter />
      </div>
    )
  }

  // ── MOBILE ──
  return (
    <>
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, height: 56, zIndex: 900,
        background: colors.charcoal, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 16px', boxShadow: shadow.sm,
      }}>
        <button onClick={() => setOpen(true)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 0, lineHeight: 1 }}>☰</button>
        <Logo size={26} onDark />
        <div style={{ width: 30, height: 30, borderRadius: '50%', background: tierColor + '33', color: tierColor, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>{initials}</div>
      </div>

      {/* Backdrop */}
      <div onClick={() => setOpen(false)} style={{
        position: 'fixed', inset: 0, zIndex: 950, background: 'rgba(0,0,0,0.5)',
        opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none', transition: 'opacity 0.25s',
      }} />

      {/* Drawer */}
      <div style={{
        position: 'fixed', top: 0, left: 0, bottom: 0, width: 264, zIndex: 960,
        background: colors.charcoal, color: '#fff', display: 'flex', flexDirection: 'column',
        padding: '20px 16px', transform: open ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.25s ease', boxShadow: open ? shadow.lg : 'none',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <Logo size={28} onDark />
          <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 24, cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        <NavButtons />
        <UserFooter />
      </div>
    </>
  )
}