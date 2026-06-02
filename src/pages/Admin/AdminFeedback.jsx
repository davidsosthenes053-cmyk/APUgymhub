import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function AdminFeedback() {
  const [feedbacks, setFeedbacks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('feedback').select('*, profiles(full_name, email)').order('created_at', { ascending: false })
    setFeedbacks(data ?? [])
    setLoading(false)
  }

  const avg = feedbacks.length ? (feedbacks.reduce((t, f) => t + (f.rating ?? 0), 0) / feedbacks.length).toFixed(1) : '—'

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>Feedback</h1>
        <div style={{ background: '#fff', borderRadius: 12, padding: '10px 20px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
          <span style={{ fontSize: 13, color: '#888' }}>Avg Rating </span>
          <span style={{ fontSize: 20, fontWeight: 800 }}>⭐ {avg}</span>
          <span style={{ fontSize: 13, color: '#888' }}> / 5</span>
        </div>
      </div>

      {loading ? <p style={{ color: '#aaa' }}>Loading...</p>
        : feedbacks.length === 0 ? <p style={{ color: '#aaa' }}>No feedback submitted yet.</p>
        : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {feedbacks.map(f => (
              <div key={f.id} style={{ background: '#fff', borderRadius: 16, padding: '20px 22px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <p style={{ margin: '0 0 2px', fontSize: 14, fontWeight: 600 }}>{f.profiles?.full_name ?? 'Anonymous'}</p>
                    <p style={{ margin: 0, fontSize: 12, color: '#888' }}>{f.profiles?.email}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {[1, 2, 3, 4, 5].map(star => <span key={star} style={{ fontSize: 16, color: star <= (f.rating ?? 0) ? '#f59e0b' : '#e0e0e0' }}>★</span>)}
                  </div>
                </div>
                <p style={{ margin: '0 0 8px', fontSize: 14, color: '#444', lineHeight: 1.6 }}>{f.message}</p>
                {f.image_urls?.length > 0 && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 8px' }}>
                    {f.image_urls.map((u, i) => (
                      <a key={i} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: 10, border: '1px solid #eee' }} /></a>
                    ))}
                  </div>
                )}
                <p style={{ margin: 0, fontSize: 12, color: '#bbb' }}>{new Date(f.created_at).toLocaleDateString('en-MY', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            ))}
          </div>
        )}
    </div>
  )
}