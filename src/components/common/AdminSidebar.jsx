import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useIsMobile } from '../../lib/useIsMobile'
import Logo from './Logo'
import { colors, shadow } from '../../theme'

const LINKS = [
  { label: 'Overview', path: '/admin', icon: '📊' },
  { label: 'Members', path: '/admin/members', icon: '👥' },
  { label: 'Sessions', path: '/admin/sessions', icon: '📅' },
  { label: 'Announcements', path: '/admin/announcements', icon: '📢' },
  { label: 'Memberships', path: '/admin/memberships', icon: '💳' },
  { label: 'Feedback', path: '/admin/feedback', icon: '💬' },
  { label: 'Merchandise', path: '/admin/merchandise', icon: '🛍️' },
  { label: 'Support Contacts', path: '/admin/contacts', icon: '📞' },
]

export default function AdminSidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)

  useEffect(() => { setOpen(false) }, [location.pathname])

  async function signOut() {
    await supabase.auth.signOut()
    navigate('/')
  }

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
              fontSize: 14, display: 'flex', alignItems: 'center', gap: 12,
              transition: 'all 0.15s', width: '100%',
            }}>
            <span style={{ fontSize: 17 }}>{link.icon}</span>{link.label}
          </button>
        )
      })}
    </div>
  )

  const SignOutBtn = () => (
    <button onClick={signOut}
      style={{ marginTop: 'auto', background: 'transparent', border: `1px solid ${colors.charcoalLight}`, color: '#9a9aa2', cursor: 'pointer', textAlign: 'left', padding: '11px 14px', fontSize: 14, fontWeight: 600, borderRadius: 10 }}>
      Sign Out
    </button>
  )

  const Brand = () => (
    <div>
      <Logo size={26} onDark />
      <p style={{ fontSize: 11, color: colors.orange, fontWeight: 800, letterSpacing: 2, margin: '8px 0 0', paddingLeft: 2, textTransform: 'uppercase' }}>Admin</p>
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
        <div style={{ marginBottom: 26 }}><Brand /></div>
        <NavButtons />
        <SignOutBtn />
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
        <span style={{ fontSize: 10, color: colors.orange, fontWeight: 800, letterSpacing: 1.5 }}>ADMIN</span>
      </div>

      <div onClick={() => setOpen(false)} style={{
        position: 'fixed', inset: 0, zIndex: 950, background: 'rgba(0,0,0,0.5)',
        opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none', transition: 'opacity 0.25s',
      }} />

      <div style={{
        position: 'fixed', top: 0, left: 0, bottom: 0, width: 264, zIndex: 960,
        background: colors.charcoal, color: '#fff', display: 'flex', flexDirection: 'column',
        padding: '20px 16px', transform: open ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.25s ease', boxShadow: open ? shadow.lg : 'none',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 }}>
          <Brand />
          <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 24, cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
        <NavButtons />
        <SignOutBtn />
      </div>
    </>
  )
}