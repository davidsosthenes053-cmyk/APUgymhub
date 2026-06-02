import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('announcements').select('*').order('is_pinned', { ascending: false }).order('created_at', { ascending: false })
    setAnnouncements(data ?? [])
    setLoading(false)
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Announcements</h1>
      <p style={{ color: '#7a7a82', fontSize: 14, marginBottom: 28 }}>Updates and notices from APUGymHub.</p>

      {loading ? (
        <p style={{ color: '#aaa' }}>Loading...</p>
      ) : announcements.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <p style={{ fontSize: 36, marginBottom: 12 }}>📢</p>
          <p style={{ color: '#7a7a82', fontSize: 15 }}>No announcements yet. Check back soon.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {announcements.map(a => (
            <div key={a.id} style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)', borderLeft: a.is_pinned ? '4px solid #f5a623' : '4px solid transparent' }}>
              {a.is_pinned && (
                <span style={{ fontSize: 11, fontWeight: 700, color: '#f5a623', background: '#fff8e1', padding: '2px 10px', borderRadius: 20, display: 'inline-block', marginBottom: 8 }}>📌 PINNED</span>
              )}
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 8px' }}>{a.title}</h2>
              <p style={{ color: '#555', fontSize: 14, lineHeight: 1.7, margin: '0 0 12px' }}>{a.body}</p>
              {a.image_urls?.length > 0 && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 12px' }}>
                  {a.image_urls.map((u, i) => (
                    <a key={i} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 12, border: '1px solid #eee' }} /></a>
                  ))}
                </div>
              )}
              <p style={{ color: '#bbb', fontSize: 12, margin: 0 }}>{new Date(a.created_at).toLocaleDateString('en-MY', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}