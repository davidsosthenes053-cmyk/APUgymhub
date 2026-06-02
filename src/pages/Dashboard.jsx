import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { colors } from '../theme'

export default function Dashboard() {
  const { profile, tier, isPremium } = useAuth()
  const navigate = useNavigate()
  const [upcomingBookings, setUpcomingBookings] = useState([])
  const [totalSessions, setTotalSessions] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const now = new Date()
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`

      const { data: allBookings } = await supabase
        .from('session_bookings')
        .select('*, gym_sessions(session_date, start_time, end_time)')
        .eq('user_id', profile?.id)
        .eq('status', 'confirmed')

      const upcoming = (allBookings ?? []).filter(b => {
        if (!b.gym_sessions) return false
        const sessionDate = b.gym_sessions.session_date
        const endTime = b.gym_sessions.end_time
        if (sessionDate > todayStr) return true
        if (sessionDate === todayStr && endTime > currentTime) return true
        return false
      }).slice(0, 3)

      const { count } = await supabase
        .from('session_bookings')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile?.id)
        .eq('status', 'confirmed')

      setUpcomingBookings(upcoming)
      setTotalSessions(count ?? 0)
      setLoading(false)
    }
    if (profile?.id) load()
  }, [profile])

  const tierColors = { free: colors.textMuted, premium: colors.orange, elite: '#f5a623' }
  const tierColor = tierColors[tier] ?? colors.textMuted

  const formatTime = (t) => {
    const [h, m] = t.split(':')
    const hour = parseInt(h)
    return `${hour > 12 ? hour - 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`
  }

  const stats = [
    { label: 'Total Sessions', value: totalSessions, color: colors.text },
    { label: 'Upcoming Bookings', value: upcomingBookings.length, color: colors.text },
    { label: 'Membership', value: tier.charAt(0).toUpperCase() + tier.slice(1), color: tierColor },
  ]

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>
            Welcome back, {profile?.full_name?.trim() ? profile.full_name.trim().split(' ')[0] : 'Member'} 👋
          </h1>
          <p style={{ color: colors.textMuted, marginTop: 4, fontSize: 14 }}>Here's your gym overview</p>
        </div>
        <div style={{
          background: tierColor + '22', color: tierColor, border: `1px solid ${tierColor}55`,
          padding: '6px 16px', borderRadius: 20, fontWeight: 700, fontSize: 13,
          textTransform: 'uppercase', letterSpacing: 1, whiteSpace: 'nowrap',
        }}>
          {tier} member
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16, marginBottom: 28 }}>
        {stats.map(stat => (
          <div key={stat.label} style={statCard}>
            <p style={{ color: colors.textMuted, fontSize: 13, margin: '0 0 6px' }}>{stat.label}</p>
            <h2 style={{ fontSize: 28, fontWeight: 800, margin: 0, color: stat.color }}>{stat.value}</h2>
          </div>
        ))}
      </div>

      {/* Upcoming Bookings */}
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 10 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Upcoming Sessions</h2>
          <button onClick={() => navigate('/booking')} style={linkBtn}>Book a session →</button>
        </div>

        {loading ? (
          <p style={{ color: colors.textMuted, fontSize: 14 }}>Loading...</p>
        ) : upcomingBookings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 0' }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>📅</div>
            <p style={{ color: colors.textMuted, fontSize: 15, marginBottom: 16 }}>No upcoming sessions booked yet.</p>
            <button onClick={() => navigate('/booking')} style={primaryBtn}>Book Your First Session</button>
          </div>
        ) : (
          upcomingBookings.map(b => (
            <div key={b.id} style={bookingRow}>
              <div style={sessionDot} />
              <div>
                <p style={{ fontWeight: 700, margin: 0, fontSize: 15 }}>
                  {new Date(b.gym_sessions.session_date).toLocaleDateString('en-MY', { weekday: 'long', month: 'short', day: 'numeric' })}
                </p>
                <p style={{ color: colors.textMuted, fontSize: 13, margin: '2px 0 0' }}>
                  {formatTime(b.gym_sessions.start_time)} – {formatTime(b.gym_sessions.end_time)}
                </p>
              </div>
              <span style={confirmedBadge}>Confirmed</span>
            </div>
          ))
        )}
      </div>

      {/* Freemium upsell if not premium */}
      {!isPremium && (
        <div style={{
          ...card, background: colors.charcoal, color: '#fff', marginTop: 20,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16,
        }}>
          <div style={{ flex: '1 1 240px' }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 4px', color: '#fff' }}>
              Unlock <span style={{ color: colors.orange }}>Premium</span>
            </h2>
            <p style={{ color: '#b8b8c0', fontSize: 13, margin: 0 }}>Full programs, nutrition tracking, advanced analytics and more.</p>
          </div>
          <button onClick={() => navigate('/profile')}
            onMouseEnter={e => e.currentTarget.style.background = colors.orangeDark}
            onMouseLeave={e => e.currentTarget.style.background = colors.orange}
            style={{ ...primaryBtn, background: colors.orange, whiteSpace: 'nowrap', flexShrink: 0 }}>
            Upgrade →
          </button>
        </div>
      )}
    </div>
  )
}

const statCard = { background: '#fff', borderRadius: 16, padding: '20px 22px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }
const card = { background: '#fff', borderRadius: 16, padding: '22px 24px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }
const bookingRow = { display: 'flex', alignItems: 'center', gap: 14, padding: '12px 0', borderBottom: `1px solid ${colors.border}` }
const sessionDot = { width: 10, height: 10, borderRadius: '50%', background: colors.green, flexShrink: 0 }
const confirmedBadge = { marginLeft: 'auto', background: colors.greenSoft, color: colors.green, fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 20 }
const primaryBtn = { padding: '11px 20px', background: colors.orange, color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer' }
const linkBtn = { background: 'none', border: 'none', color: colors.orange, fontWeight: 700, fontSize: 14, cursor: 'pointer', padding: 0, whiteSpace: 'nowrap' }