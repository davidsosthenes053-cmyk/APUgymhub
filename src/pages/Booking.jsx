import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

function formatTime(t) {
  const [h, m] = t.split(':')
  const hour = parseInt(h)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const display = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  return `${display}:${m} ${ampm}`
}

function isSessionPast(sessionDate, endTime) {
  const [hours, minutes] = endTime.split(':').map(Number)
  const sessionEnd = new Date(sessionDate + 'T00:00:00')
  sessionEnd.setHours(hours, minutes, 0, 0)
  return sessionEnd < new Date()
}

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getNext7Days() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    return getLocalDateString(d)
  })
}

export default function Booking() {
  const { profile } = useAuth()
  const [selectedDate, setSelectedDate] = useState(getNext7Days()[0])
  const [sessions, setSessions] = useState([])
  const [myBookings, setMyBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    if (profile?.id) loadSessions()
  }, [selectedDate, profile?.id])

  async function loadSessions() {
    setLoading(true)
    const [{ data: sessionData }, { data: bookingData }] = await Promise.all([
      supabase.from('gym_sessions').select('*').eq('session_date', selectedDate).order('start_time'),
      supabase.from('session_bookings').select('session_id').eq('user_id', profile.id).eq('status', 'confirmed')
    ])
    setSessions(sessionData ?? [])
    setMyBookings(bookingData?.map(b => b.session_id) ?? [])
    setLoading(false)
  }

  async function handleBook(session) {
    if (processing) return
    setProcessing(session.id)
    const alreadyBooked = myBookings.includes(session.id)

    if (alreadyBooked) {
      setSessions(prev => prev.map(s => s.id === session.id ? { ...s, current_bookings: Math.max(0, s.current_bookings - 1) } : s))
      setMyBookings(prev => prev.filter(id => id !== session.id))
      const { error } = await supabase.from('session_bookings').update({ status: 'cancelled' })
        .eq('user_id', profile.id).eq('session_id', session.id).eq('status', 'confirmed')
      if (error) {
        setSessions(prev => prev.map(s => s.id === session.id ? { ...s, current_bookings: s.current_bookings + 1 } : s))
        setMyBookings(prev => [...prev, session.id])
        showToast('Something went wrong. Try again.', 'error')
      } else showToast('Booking cancelled.')
    } else {
      if (session.current_bookings >= session.max_capacity) {
        showToast('Session is full.', 'error'); setProcessing(null); return
      }
      setSessions(prev => prev.map(s => s.id === session.id ? { ...s, current_bookings: s.current_bookings + 1 } : s))
      setMyBookings(prev => [...prev, session.id])
      const { error } = await supabase.from('session_bookings').upsert(
        { user_id: profile.id, session_id: session.id, status: 'confirmed' },
        { onConflict: 'user_id,session_id' }
      )
      if (error) {
        setSessions(prev => prev.map(s => s.id === session.id ? { ...s, current_bookings: s.current_bookings - 1 } : s))
        setMyBookings(prev => prev.filter(id => id !== session.id))
        showToast('Something went wrong. Try again.', 'error')
      } else showToast('Session booked! See you there 💪')
    }
    setProcessing(null)
  }

  function showToast(msg, type = 'success') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const days = getNext7Days()
  const availableSessions = sessions.filter(s => !isSessionPast(s.session_date, s.end_time))

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Book a Session</h1>
      <p style={{ color: '#7a7a82', fontSize: 14, marginBottom: 24 }}>
        Each session is 2 hours. Max 30 people. Book as many slots as you like.
      </p>

      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 999,
          background: toast.type === 'error' ? '#fff0f0' : '#f0fdf4',
          color: toast.type === 'error' ? '#dc2626' : '#16a34a',
          padding: '12px 20px', borderRadius: 12, fontWeight: 700, fontSize: 14,
          boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
        }}>{toast.msg}</div>
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 28, overflowX: 'auto', paddingBottom: 4 }}>
        {days.map(day => {
          const d = new Date(day + 'T00:00:00')
          const isSelected = day === selectedDate
          return (
            <button key={day} onClick={() => setSelectedDate(day)} style={{
              flexShrink: 0, minWidth: 72, padding: '10px 16px', borderRadius: 12, textAlign: 'center',
              border: isSelected ? '2px solid #1a1a1d' : '1px solid #e0e0e0',
              background: isSelected ? '#1a1a1d' : '#fff',
              color: isSelected ? '#fff' : '#333',
              fontWeight: 600, fontSize: 13, cursor: 'pointer', transition: 'all 0.15s',
            }}>
              <div style={{ fontSize: 11, marginBottom: 2 }}>{d.toLocaleDateString('en-MY', { weekday: 'short' })}</div>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{d.getDate()}</div>
              <div style={{ fontSize: 10, color: isSelected ? '#aaa' : '#bbb' }}>{d.toLocaleDateString('en-MY', { month: 'short' })}</div>
            </button>
          )
        })}
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...Array(6)].map((_, i) => (
            <div key={i} style={{ height: 80, borderRadius: 14, background: '#f0f0f0', animation: 'pulse 1.5s ease-in-out infinite' }} />
          ))}
          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
        </div>
      ) : availableSessions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0' }}>
          <p style={{ fontSize: 32, marginBottom: 12 }}>🕐</p>
          <p style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No available sessions</p>
          <p style={{ color: '#7a7a82', fontSize: 14 }}>
            {selectedDate === getLocalDateString() ? 'All sessions for today have ended. Pick another day.' : 'No sessions available for this date.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {availableSessions.map(session => {
            const isBooked = myBookings.includes(session.id)
            const isFull = session.current_bookings >= session.max_capacity
            const spotsLeft = session.max_capacity - session.current_bookings
            const isProcessing = processing === session.id
            return (
              <div key={session.id} style={{
                background: '#fff', borderRadius: 16, padding: '18px 22px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
                border: isBooked ? '2px solid #16a34a' : '1px solid #f0f0f0',
                transition: 'border 0.2s', opacity: isProcessing ? 0.7 : 1, gap: 12, flexWrap: 'wrap',
              }}>
                <div>
                  <h3 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 700 }}>
                    {formatTime(session.start_time)} – {formatTime(session.end_time)}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13,
                    color: isFull && !isBooked ? '#dc2626' : spotsLeft <= 5 ? '#f59e0b' : '#7a7a82',
                    fontWeight: spotsLeft <= 5 ? 600 : 400 }}>
                    {isBooked ? '✓ You are booked' : isFull ? 'Session full' : `${spotsLeft} spot${spotsLeft !== 1 ? 's' : ''} left`}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ width: 80 }}>
                    <div style={{ height: 4, background: '#f0f0f0', borderRadius: 99, overflow: 'hidden' }}>
                      <div style={{ height: 4, borderRadius: 99,
                        width: `${Math.min(100, (session.current_bookings / session.max_capacity) * 100)}%`,
                        background: isFull ? '#dc2626' : spotsLeft <= 5 ? '#f59e0b' : '#16a34a', transition: 'width 0.4s ease' }} />
                    </div>
                    <p style={{ fontSize: 11, color: '#bbb', margin: '3px 0 0', textAlign: 'right' }}>{session.current_bookings}/{session.max_capacity}</p>
                  </div>
                  <button onClick={() => handleBook(session)} disabled={isProcessing || (isFull && !isBooked)} style={{
                    padding: '10px 22px', borderRadius: 12, border: 'none', fontWeight: 700, fontSize: 14,
                    cursor: isProcessing || (isFull && !isBooked) ? 'not-allowed' : 'pointer',
                    background: isProcessing ? '#e0e0e0' : isBooked ? '#fff0f0' : isFull ? '#f0f0f0' : '#ff5a1f',
                    color: isProcessing ? '#999' : isBooked ? '#dc2626' : isFull ? '#999' : '#fff',
                    transition: 'all 0.2s', minWidth: 90,
                  }}>
                    {isProcessing ? '...' : isBooked ? 'Cancel' : isFull ? 'Full' : 'Book'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}