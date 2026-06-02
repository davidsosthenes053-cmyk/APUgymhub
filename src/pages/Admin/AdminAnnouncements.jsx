import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import ImageUploader from '../../components/common/ImageUploader'

export default function AdminAnnouncements() {
  const { profile } = useAuth()
  const [announcements, setAnnouncements] = useState([])
  const [form, setForm] = useState({ title: '', body: '', is_pinned: false })
  const [images, setImages] = useState([])
  const [posting, setPosting] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('announcements').select('*').order('created_at', { ascending: false })
    setAnnouncements(data ?? [])
    setLoading(false)
  }

  async function post(e) {
    e.preventDefault()
    if (!form.title.trim() || !form.body.trim()) return
    setPosting(true)
    await supabase.from('announcements').insert({ title: form.title, body: form.body, is_pinned: form.is_pinned, posted_by: profile.id, image_urls: images })
    setForm({ title: '', body: '', is_pinned: false })
    setImages([])
    await load()
    setPosting(false)
  }

  async function deleteAnnouncement(a) {
    // remove attached photos from storage so we don't leave orphaned files
    if (a.image_urls?.length > 0) {
      const paths = a.image_urls
        .map(u => {
          const marker = '/uploads/'
          const i = u.indexOf(marker)
          return i === -1 ? null : u.slice(i + marker.length)
        })
        .filter(Boolean)
      if (paths.length > 0) {
        await supabase.storage.from('uploads').remove(paths)
      }
    }
    await supabase.from('announcements').delete().eq('id', a.id)
    setAnnouncements(prev => prev.filter(x => x.id !== a.id))
  }

  async function togglePin(a) {
    await supabase.from('announcements').update({ is_pinned: !a.is_pinned }).eq('id', a.id)
    await load()
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 20 }}>Announcements</h1>

      <div style={card}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Post New Announcement</h2>
        <form onSubmit={post}>
          <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required style={input} />
          <textarea placeholder="Write your announcement here..." value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} required rows={4} style={{ ...input, resize: 'vertical' }} />
          <ImageUploader urls={images} setUrls={setImages} folder="announcements" />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.is_pinned} onChange={e => setForm({ ...form, is_pinned: e.target.checked })} />
              Pin this announcement
            </label>
            <button type="submit" disabled={posting} style={primaryBtn}>{posting ? 'Posting...' : '📢 Post Announcement'}</button>
          </div>
        </form>
      </div>

      <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {loading ? <p style={{ color: '#aaa' }}>Loading...</p>
          : announcements.length === 0 ? <p style={{ color: '#aaa' }}>No announcements yet.</p>
          : announcements.map(a => (
            <div key={a.id} style={{ ...card, borderLeft: a.is_pinned ? '4px solid #f5a623' : '4px solid transparent' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 220px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    {a.is_pinned && <span style={{ fontSize: 11, fontWeight: 700, color: '#f5a623', background: '#fff8e1', padding: '2px 8px', borderRadius: 20 }}>📌 PINNED</span>}
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>{a.title}</h3>
                  </div>
                  <p style={{ color: '#555', fontSize: 14, margin: '0 0 8px', lineHeight: 1.6 }}>{a.body}</p>
                  {a.image_urls?.length > 0 && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 8px' }}>
                      {a.image_urls.map((u, i) => (
                        <a key={i} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" style={{ width: 70, height: 70, objectFit: 'cover', borderRadius: 8, border: '1px solid #eee' }} /></a>
                      ))}
                    </div>
                  )}
                  <p style={{ color: '#bbb', fontSize: 12, margin: 0 }}>{new Date(a.created_at).toLocaleDateString('en-MY', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => togglePin(a)} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>{a.is_pinned ? 'Unpin' : 'Pin'}</button>
                  <button onClick={() => deleteAnnouncement(a)} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #fff0f0', background: '#fff', color: '#dc2626', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Delete</button>
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  )
}

const card = { background: '#fff', borderRadius: 16, padding: '22px 24px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }
const input = { width: '100%', padding: '11px 14px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, marginBottom: 14, boxSizing: 'border-box' }
const primaryBtn = { padding: '11px 22px', background: '#ff5a1f', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer' }