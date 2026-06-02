import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

function formatTime(t) {
  const [h, m] = t.split(':')
  const hour = parseInt(h)
  return `${hour > 12 ? hour - 12 : hour === 0 ? 12 : hour}:${m} ${hour >= 12 ? 'PM' : 'AM'}`
}

function getNext14Days() {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    return d.toLocaleDateString('en-CA')
  })
}

export default function AdminSessions() {
  const [selectedDate, setSelectedDate] = useState(getNext14Days()[0])
  const [sessions, setSessions] = useState([])
  const [expanded, setExpanded] = useState(null)
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadSessions() }, [selectedDate])

  async function loadSessions() {
    setLoading(true)
    const { data } = await supabase.from('gym_sessions').select('*').eq('session_date', selectedDate).order('start_time')
    setSessions(data ?? [])
    setLoading(false)
    setExpanded(null)
  }

  async function loadBookings(sessionId) {
    if (expanded === sessionId) { setExpanded(null); return }
    const { data } = await supabase
      .from('session_bookings')
      .select('*, profiles(full_name, email, student_id, user_type)')
      .eq('session_id', sessionId)
      .eq('status', 'confirmed')
    setBookings(data ?? [])
    setExpanded(sessionId)
  }

  async function markNoShow(bookingId) {
    await supabase.from('session_bookings').update({ status: 'no_show' }).eq('id', bookingId)
    setBookings(prev => prev.filter(b => b.id !== bookingId))
  }

  const days = getNext14Days()

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 20 }}>Session Management</h1>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, overflowX: 'auto', paddingBottom: 4 }}>
        {days.map(day => {
          const d = new Date(day + 'T00:00:00')
          const isSelected = day === selectedDate
          return (
            <button key={day} onClick={() => setSelectedDate(day)} style={{
              flexShrink: 0, minWidth: 64, padding: '8px 12px', borderRadius: 10, textAlign: 'center',
              border: isSelected ? '2px solid #1a1a1d' : '1px solid #ddd',
              background: isSelected ? '#1a1a1d' : '#fff',
              color: isSelected ? '#fff' : '#333',
              fontWeight: 600, fontSize: 12, cursor: 'pointer',
            }}>
              <div>{d.toLocaleDateString('en-MY', { weekday: 'short' })}</div>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{d.getDate()}</div>
            </button>
          )
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {loading ? (
          <p style={{ color: '#aaa' }}>Loading...</p>
        ) : sessions.map(s => {
          const isFull = s.current_bookings >= s.max_capacity
          const pct = Math.round((s.current_bookings / s.max_capacity) * 100)
          const isOpen = expanded === s.id
          return (
            <div key={s.id} style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
              <div onClick={() => loadBookings(s.id)} style={{ padding: '18px 22px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700 }}>{formatTime(s.start_time)} – {formatTime(s.end_time)}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 120, height: 4, background: '#f0f0f0', borderRadius: 99 }}>
                      <div style={{ height: 4, borderRadius: 99, width: `${pct}%`, background: isFull ? '#dc2626' : pct >= 70 ? '#f59e0b' : '#16a34a' }} />
                    </div>
                    <span style={{ fontSize: 13, color: '#888' }}>{s.current_bookings}/{s.max_capacity} booked</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {isFull && <span style={{ fontSize: 12, fontWeight: 700, color: '#dc2626', background: '#fff0f0', padding: '3px 10px', borderRadius: 20 }}>FULL</span>}
                  <span style={{ fontSize: 18, color: '#888' }}>{isOpen ? '▲' : '▼'}</span>
                </div>
              </div>

              {isOpen && (
                <div style={{ borderTop: '1px solid #f5f5f5', padding: '16px 22px', overflowX: 'auto' }}>
                  {bookings.length === 0 ? (
                    <p style={{ color: '#aaa', fontSize: 14 }}>No confirmed bookings for this session.</p>
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 520 }}>
                      <thead>
                        <tr>
                          {['Name', 'Email', 'ID', 'Type', 'Action'].map(h => (
                            <th key={h} style={{ textAlign: 'left', fontSize: 11, color: '#aaa', fontWeight: 700, padding: '0 0 10px', textTransform: 'uppercase' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.map(b => (
                          <tr key={b.id} style={{ borderTop: '1px solid #f5f5f5' }}>
                            <td style={{ padding: '10px 0', fontSize: 14, fontWeight: 600 }}>{b.profiles?.full_name}</td>
                            <td style={{ padding: '10px 0', fontSize: 13, color: '#666' }}>{b.profiles?.email}</td>
                            <td style={{ padding: '10px 0', fontSize: 13, color: '#666' }}>{b.profiles?.student_id ?? '—'}</td>
                            <td style={{ padding: '10px 0' }}>
                              <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20,
                                background: b.profiles?.user_type === 'apu' ? '#e0e7ff' : '#f0fdf4', color: b.profiles?.user_type === 'apu' ? '#4f46e5' : '#16a34a' }}>
                                {b.profiles?.user_type === 'apu' ? 'APU' : 'Ext'}
                              </span>
                            </td>
                            <td style={{ padding: '10px 0' }}>
                              <button onClick={() => markNoShow(b.id)} style={{ padding: '5px 12px', borderRadius: 8, border: '1px solid #fff0f0', background: '#fff', color: '#dc2626', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                                No-show
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}