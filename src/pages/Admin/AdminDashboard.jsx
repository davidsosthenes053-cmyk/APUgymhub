import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import AdminAnalytics from './AdminAnalytics'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalMembers: 0, todayBookings: 0, activeElite: 0, activePremium: 0,
    todaySessions: [], recentMembers: [],
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadStats() }, [])

  async function loadStats() {
    const today = new Date().toLocaleDateString('en-CA')
    const [
      { count: totalMembers }, { count: activeElite }, { count: activePremium },
      { data: todaySessionsData }, { data: recentMembers },
    ] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('is_admin', false),
      supabase.from('user_memberships').select('*', { count: 'exact', head: true }).eq('status', 'active').eq('plan_id', 3),
      supabase.from('user_memberships').select('*', { count: 'exact', head: true }).eq('status', 'active').eq('plan_id', 2),
      supabase.from('gym_sessions').select('*').eq('session_date', today).order('start_time'),
      supabase.from('profiles').select('full_name, email, user_type, created_at').eq('is_admin', false).order('created_at', { ascending: false }).limit(5),
    ])

    const calculatedBookings = (todaySessionsData || []).reduce((acc, s) => acc + (s.current_bookings || 0), 0)

    setStats({
      totalMembers: totalMembers ?? 0,
      todayBookings: calculatedBookings,
      activeElite: activeElite ?? 0,
      activePremium: activePremium ?? 0,
      todaySessions: todaySessionsData ?? [],
      recentMembers: recentMembers ?? [],
    })
    setLoading(false)
  }

  function formatTime(t) {
    if (!t) return '--:--'
    const [h, m] = t.split(':')
    const hour = parseInt(h)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const display = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
    return `${display}:${m} ${ampm}`
  }

  const statCards = [
    { label: 'Total Members', value: stats.totalMembers, color: '#1a1a1d', sub: 'registered users', path: '/admin/members' },
    { label: "Today's Bookings", value: stats.todayBookings, color: '#16a34a', sub: 'confirmed sessions', path: '/admin/sessions' },
    { label: 'Premium Members', value: stats.activePremium, color: '#ff5a1f', sub: 'active subscriptions', path: '/admin/memberships' },
    { label: 'Elite Members', value: stats.activeElite, color: '#f5a623', sub: 'active subscriptions', path: '/admin/memberships' },
  ]

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>Admin Overview</h1>
        <p style={{ color: '#888', fontSize: 14, marginTop: 4 }}>
          {new Date().toLocaleDateString('en-MY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
        {statCards.map(s => (
          <div key={s.label} onClick={() => navigate(s.path)} style={{
            background: '#fff', borderRadius: 16, padding: '20px 22px', cursor: 'pointer',
            boxShadow: '0 2px 12px rgba(0,0,0,0.06)', borderLeft: `4px solid ${s.color}`, transition: 'transform 0.15s',
          }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <p style={{ color: '#888', fontSize: 13, margin: '0 0 8px' }}>{s.label}</p>
            <h2 style={{ fontSize: 32, fontWeight: 800, margin: '0 0 4px', color: s.color }}>{loading ? '—' : s.value}</h2>
            <p style={{ color: '#bbb', fontSize: 12, margin: 0 }}>{s.sub}</p>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Today's Sessions</h2>
            <button onClick={() => navigate('/admin/sessions')} style={linkBtn}>View all →</button>
          </div>
          {stats.todaySessions.length === 0 ? (
            <p style={{ color: '#aaa', fontSize: 14 }}>No sessions today.</p>
          ) : stats.todaySessions.map(s => {
            const pct = Math.round((s.current_bookings / s.max_capacity) * 100)
            const isFull = s.current_bookings >= s.max_capacity
            const isLow = s.max_capacity - s.current_bookings <= 5
            return (
              <div key={s.id} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{formatTime(s.start_time)} – {formatTime(s.end_time)}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: isFull ? '#dc2626' : isLow ? '#f59e0b' : '#16a34a' }}>
                    {s.current_bookings}/{s.max_capacity}
                  </span>
                </div>
                <div style={{ height: 6, background: '#f0f0f0', borderRadius: 99 }}>
                  <div style={{ height: 6, borderRadius: 99, width: `${pct}%`, background: isFull ? '#dc2626' : isLow ? '#f59e0b' : '#16a34a', transition: 'width 0.4s' }} />
                </div>
              </div>
            )
          })}
        </div>

        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Recent Members</h2>
            <button onClick={() => navigate('/admin/members')} style={linkBtn}>View all →</button>
          </div>
          {stats.recentMembers.length === 0 ? (
            <p style={{ color: '#aaa', fontSize: 14 }}>No members yet.</p>
          ) : stats.recentMembers.map((m, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #f5f5f5' }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%',
                background: m.user_type === 'apu' ? '#e0e7ff' : '#f0fdf4', color: m.user_type === 'apu' ? '#4f46e5' : '#16a34a',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                {m.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{m.full_name}</p>
                <p style={{ margin: 0, fontSize: 12, color: '#888' }}>{m.user_type === 'apu' ? 'APU Student' : 'External'}</p>
              </div>
              <span style={{ fontSize: 11, color: '#bbb' }}>{new Date(m.created_at).toLocaleDateString('en-MY', { month: 'short', day: 'numeric' })}</span>
            </div>
          ))}
        </div>
      </div>

      <AdminAnalytics />
    </div>
  )
}

const card = { background: '#fff', borderRadius: 16, padding: '22px 24px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }
const linkBtn = { background: 'none', border: 'none', color: '#ff5a1f', fontWeight: 700, fontSize: 14, cursor: 'pointer', padding: 0 }