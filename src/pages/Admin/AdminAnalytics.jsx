import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'

const SLOT_ORDER = ['09:30:00', '11:30:00', '13:30:00', '15:30:00', '17:30:00', '19:30:00']
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const PURPLE = '#ff5a1f'

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function fmtTime(t) {
  if (!t) return '—'
  const [h, m] = t.split(':')
  const hr = parseInt(h)
  const ampm = hr >= 12 ? 'PM' : 'AM'
  const h12 = hr % 12 === 0 ? 12 : hr % 12
  return `${h12}:${m} ${ampm}`
}

function weekStartLabel(dateStr) {
  const d = new Date(dateStr)
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  return ymd(d)
}

function shortDate(dateStr) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })
}

function monthLabel(key) {
  const [y, m] = key.split('-')
  return new Date(parseInt(y), parseInt(m) - 1, 1).toLocaleDateString('en-MY', { month: 'short', year: 'numeric' })
}

export default function AdminAnalytics() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState('3m')          // '30d' | '3m' | '6m'
  const [granularity, setGranularity] = useState('weekly') // 'daily' | 'weekly' | 'monthly'

  useEffect(() => { load() }, [range])

  async function load() {
    setLoading(true)
    const days = range === '30d' ? 30 : range === '3m' ? 90 : 180
    const start = new Date(); start.setDate(start.getDate() - days)
    const today = new Date()

    const { data } = await supabase
      .from('gym_sessions')
      .select('session_date, start_time, current_bookings, max_capacity')
      .gte('session_date', ymd(start))
      .lte('session_date', ymd(today))
      .order('session_date')

    setSessions(data ?? [])
    setLoading(false)
  }

  const cap = s => Number(s.max_capacity ?? s.capacity ?? 30)
  const att = s => Number(s.current_bookings ?? 0)

  // ── Peak by hour (slot) ──
  const byHour = useMemo(() => {
    const map = {}
    SLOT_ORDER.forEach(t => { map[t] = { booked: 0, capacity: 0 } })
    sessions.forEach(s => {
      const key = s.start_time
      if (!map[key]) map[key] = { booked: 0, capacity: 0 }
      map[key].booked += att(s)
      map[key].capacity += cap(s)
    })
    return SLOT_ORDER.map(t => ({
      label: fmtTime(t),
      booked: map[t]?.booked ?? 0,
      fill: map[t]?.capacity ? Math.round((map[t].booked / map[t].capacity) * 100) : 0,
    }))
  }, [sessions])

  // ── Peak by weekday ──
  const byDay = useMemo(() => {
    const map = {}
    DAYS.forEach(d => { map[d] = 0 })
    sessions.forEach(s => {
      const idx = (new Date(s.session_date).getDay() + 6) % 7
      map[DAYS[idx]] += att(s)
    })
    return DAYS.map(d => ({ label: d, booked: map[d] }))
  }, [sessions])

  // ── Attendance over time ──
  const overTime = useMemo(() => {
    const map = {}
    sessions.forEach(s => {
      let key, label
      if (granularity === 'daily') { key = s.session_date; label = shortDate(s.session_date) }
      else if (granularity === 'weekly') { key = weekStartLabel(s.session_date); label = shortDate(key) }
      else { key = s.session_date.slice(0, 7); label = monthLabel(key) }
      if (!map[key]) map[key] = { label, booked: 0 }
      map[key].booked += att(s)
    })
    return Object.keys(map).sort().map(k => map[k])
  }, [sessions, granularity])

  // ── Summary ──
  const totalAttendance = sessions.reduce((t, s) => t + att(s), 0)
  const busiestSlot = [...byHour].sort((a, b) => b.booked - a.booked)[0]
  const busiestDay = [...byDay].sort((a, b) => b.booked - a.booked)[0]
  const totalCap = sessions.reduce((t, s) => t + cap(s), 0)
  const avgFill = totalCap ? Math.round((totalAttendance / totalCap) * 100) : 0

  if (loading) return <p style={{ color: '#aaa', marginTop: 24 }}>Loading analytics...</p>

  const noData = sessions.length === 0 || totalAttendance === 0

  return (
    <div style={{ marginTop: 36 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Attendance Analytics</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          {[{ k: '30d', l: 'Last 30 days' }, { k: '3m', l: 'Last 3 months' }, { k: '6m', l: 'Last 6 months' }].map(r => (
            <button key={r.k} onClick={() => setRange(r.k)} style={{
              padding: '7px 14px', borderRadius: 9, fontSize: 12, fontWeight: 700, cursor: 'pointer',
              border: range === r.k ? `2px solid ${PURPLE}` : '1px solid #e0e0e0',
              background: range === r.k ? PURPLE : '#fff', color: range === r.k ? '#fff' : '#666',
            }}>{r.l}</button>
          ))}
        </div>
      </div>

      {noData ? (
        <div style={{ ...card, textAlign: 'center', padding: '48px 24px' }}>
          <p style={{ fontSize: 32, margin: '0 0 8px' }}>📊</p>
          <p style={{ color: '#888', fontSize: 14, margin: 0 }}>No attendance data in this period yet. Once members book sessions, trends appear here.</p>
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 24 }}>
            <Stat label="Total Attendance" value={totalAttendance} sub="check-ins booked" color="#22c55e" />
            <Stat label="Busiest Time" value={busiestSlot?.label ?? '—'} sub={`${busiestSlot?.booked ?? 0} bookings`} color={PURPLE} />
            <Stat label="Busiest Day" value={busiestDay?.label ?? '—'} sub={`${busiestDay?.booked ?? 0} bookings`} color="#f59e0b" />
            <Stat label="Avg Fill Rate" value={`${avgFill}%`} sub="of capacity used" color="#3b82f6" />
          </div>

          {/* Peak times by hour */}
          <div style={{ ...card, marginBottom: 18 }}>
            <h3 style={chartTitle}>Peak Times — Busiest Hours</h3>
            <VBars data={byHour} valueKey="booked" color={PURPLE} />
          </div>

          {/* Peak by weekday */}
          <div style={{ ...card, marginBottom: 18 }}>
            <h3 style={chartTitle}>Busiest Days of the Week</h3>
            <VBars data={byDay} valueKey="booked" color="#f59e0b" />
          </div>

          {/* Attendance over time */}
          <div style={{ ...card, marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
              <h3 style={{ ...chartTitle, margin: 0 }}>Attendance Over Time</h3>
              <div style={{ display: 'flex', gap: 6 }}>
                {['daily', 'weekly', 'monthly'].map(g => (
                  <button key={g} onClick={() => setGranularity(g)} style={{
                    padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', textTransform: 'capitalize',
                    border: granularity === g ? '2px solid #111' : '1px solid #e0e0e0',
                    background: granularity === g ? '#111' : '#fff', color: granularity === g ? '#fff' : '#666',
                  }}>{g}</button>
                ))}
              </div>
            </div>
            <VBars data={overTime} valueKey="booked" color="#22c55e" scroll />
          </div>

          {/* Fill rate per slot */}
          <div style={card}>
            <h3 style={chartTitle}>Per-Session Fill Rate</h3>
            <p style={{ color: '#888', fontSize: 12, margin: '0 0 16px' }}>How full each time slot gets on average (of 30 spaces).</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {byHour.map(slot => (
                <div key={slot.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{slot.label}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: slot.fill >= 80 ? '#dc2626' : slot.fill >= 50 ? '#f59e0b' : '#16a34a' }}>{slot.fill}%</span>
                  </div>
                  <div style={{ height: 10, background: '#f0f0f0', borderRadius: 99 }}>
                    <div style={{ height: 10, borderRadius: 99, width: `${slot.fill}%`, transition: 'width 0.4s',
                      background: slot.fill >= 80 ? '#dc2626' : slot.fill >= 50 ? '#f59e0b' : '#16a34a' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function VBars({ data, valueKey, color, scroll }) {
  const max = Math.max(...data.map(d => d[valueKey]), 1)
  return (
    <div style={{ display: 'flex', gap: scroll ? 10 : 14, alignItems: 'flex-end', height: 180, overflowX: scroll ? 'auto' : 'visible', paddingBottom: 4 }}>
      {data.map((d, i) => {
        const h = Math.round((d[valueKey] / max) * 140)
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: scroll ? '0 0 auto' : 1, minWidth: scroll ? 42 : 0 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#666', marginBottom: 4 }}>{d[valueKey]}</span>
            <div style={{ width: '100%', maxWidth: 48, height: Math.max(h, 3), background: color, borderRadius: '6px 6px 0 0', transition: 'height 0.4s' }} />
            <span style={{ fontSize: 10, color: '#888', marginTop: 6, textAlign: 'center', whiteSpace: 'nowrap' }}>{d.label}</span>
          </div>
        )
      })}
    </div>
  )
}

const Stat = ({ label, value, sub, color }) => (
  <div style={{ ...card, padding: '16px 18px', borderTop: `3px solid ${color}` }}>
    <p style={{ fontSize: 11, color: '#888', margin: '0 0 5px', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</p>
    <p style={{ fontSize: 22, fontWeight: 800, margin: 0, color }}>{value}</p>
    <p style={{ fontSize: 11, color: '#aaa', margin: '2px 0 0' }}>{sub}</p>
  </div>
)

const card = { background: '#fff', borderRadius: 14, padding: '20px 22px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }
const chartTitle = { fontSize: 15, fontWeight: 700, margin: '0 0 16px' }