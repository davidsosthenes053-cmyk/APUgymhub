import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { colors } from '../../theme'

const MAX_FILES = 4
const MAX_BYTES = 5 * 1024 * 1024

export default function ImageUploader({ urls, setUrls, folder = 'misc' }) {
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState('')

  async function handleFiles(e) {
    setErr('')
    const files = Array.from(e.target.files ?? [])
    e.target.value = '' // allow re-selecting same file
    if (!files.length) return

    if (urls.length + files.length > MAX_FILES) {
      setErr(`You can attach up to ${MAX_FILES} photos.`)
      return
    }
    for (const f of files) {
      if (!f.type.startsWith('image/')) { setErr('Only image files are allowed.'); return }
      if (f.size > MAX_BYTES) { setErr('Each photo must be under 5MB.'); return }
    }

    setUploading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const newUrls = []
    for (const f of files) {
      const ext = f.name.split('.').pop()
      const path = `${folder}/${user?.id ?? 'anon'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error } = await supabase.storage.from('uploads').upload(path, f, { upsert: false })
      if (error) { setErr('Upload failed. Try again.'); setUploading(false); return }
      const { data } = supabase.storage.from('uploads').getPublicUrl(path)
      newUrls.push(data.publicUrl)
    }
    setUrls([...urls, ...newUrls])
    setUploading(false)
  }

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: urls.length ? 10 : 0 }}>
        {urls.map((u, i) => (
          <div key={i} style={{ position: 'relative', width: 80, height: 80, borderRadius: 10, overflow: 'hidden', border: '1px solid #e0e0e0' }}>
            <img src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <button type="button" onClick={() => setUrls(urls.filter((_, idx) => idx !== i))}
              style={{ position: 'absolute', top: 2, right: 2, width: 20, height: 20, borderRadius: '50%', border: 'none', background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 12, cursor: 'pointer', lineHeight: 1 }}>×</button>
          </div>
        ))}
      </div>
      {urls.length < MAX_FILES && (
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 16px', borderRadius: 10, border: `1.5px dashed ${colors.border}`, cursor: uploading ? 'default' : 'pointer', fontSize: 14, fontWeight: 600, color: colors.textMuted, background: '#fafafa' }}>
          {uploading ? 'Uploading…' : '📷 Add photo'}
          <input type="file" accept="image/*" multiple onChange={handleFiles} disabled={uploading} style={{ display: 'none' }} />
        </label>
      )}
      {err && <p style={{ color: colors.red, fontSize: 12, margin: '8px 0 0', fontWeight: 600 }}>{err}</p>}
    </div>
  )
}