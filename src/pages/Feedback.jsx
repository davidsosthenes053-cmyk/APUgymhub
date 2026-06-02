import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import ImageUploader from '../components/common/ImageUploader'

export default function Feedback() {
  const { profile } = useAuth()
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [message, setMessage] = useState('')
  const [images, setImages] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [myFeedback, setMyFeedback] = useState([])
  const [loading, setLoading] = useState(true)
  const [confirmId, setConfirmId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => { if (profile?.id) loadMyFeedback() }, [profile])

  async function loadMyFeedback() {
    const { data } = await supabase.from('feedback').select('*').eq('user_id', profile.id).order('created_at', { ascending: false })
    setMyFeedback(data ?? [])
    setLoading(false)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!rating) return
    setSubmitting(true)
    const { error } = await supabase.from('feedback').insert({ user_id: profile.id, message, rating, image_urls: images })
    if (!error) {
      setSubmitted(true); setRating(0); setMessage(''); setImages([])
      await loadMyFeedback()
      setTimeout(() => setSubmitted(false), 4000)
    }
    setSubmitting(false)
  }

  async function handleDelete(f) {
    setDeletingId(f.id)

    // remove any attached photos from storage so we don't leave orphaned files
    if (f.image_urls?.length > 0) {
      const paths = f.image_urls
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

    const { error } = await supabase.from('feedback').delete().eq('id', f.id)
    if (!error) {
      setMyFeedback(prev => prev.filter(x => x.id !== f.id))
    }
    setConfirmId(null)
    setDeletingId(null)
  }

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Feedback</h1>
      <p style={{ color: '#7a7a82', fontSize: 14, marginBottom: 28 }}>Help us improve APUGymHub. Your feedback goes directly to the team.</p>

      <div style={card}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Share your feedback</h2>

        {submitted && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
            <p style={{ margin: 0, color: '#16a34a', fontWeight: 600, fontSize: 14 }}>Thank you! Your feedback has been submitted.</p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 20 }}>
            <p style={{ fontSize: 13, color: '#7a7a82', marginBottom: 10, fontWeight: 600 }}>How would you rate your experience?</p>
            <div style={{ display: 'flex', gap: 8 }}>
              {[1, 2, 3, 4, 5].map(star => (
                <button key={star} type="button" onClick={() => setRating(star)} onMouseEnter={() => setHovered(star)} onMouseLeave={() => setHovered(0)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: 36, lineHeight: 1, color: star <= (hovered || rating) ? '#f59e0b' : '#e0e0e0', transition: 'color 0.15s' }}>★</button>
              ))}
            </div>
            {rating > 0 && <p style={{ fontSize: 13, color: '#7a7a82', marginTop: 6 }}>{['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][rating]}</p>}
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 13, color: '#7a7a82', fontWeight: 600, display: 'block', marginBottom: 8 }}>Tell us more (optional)</label>
            <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="What did you like? What can we improve?" rows={4}
              style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, resize: 'vertical', fontFamily: 'inherit', boxSizing: 'border-box' }} />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 13, color: '#7a7a82', fontWeight: 600, display: 'block', marginBottom: 8 }}>Add photos (optional)</label>
            <ImageUploader urls={images} setUrls={setImages} folder="feedback" />
          </div>

          <button type="submit" disabled={!rating || submitting}
            style={{ padding: '12px 28px', borderRadius: 12, border: 'none', fontWeight: 700, fontSize: 14,
              cursor: !rating || submitting ? 'not-allowed' : 'pointer',
              background: !rating || submitting ? '#e0e0e0' : '#ff5a1f', color: !rating || submitting ? '#aaa' : '#fff' }}>
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>
      </div>

      {!loading && myFeedback.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Your previous feedback</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {myFeedback.map(f => (
              <div key={f.id} style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ display: 'flex', gap: 3 }}>
                    {[1, 2, 3, 4, 5].map(star => <span key={star} style={{ fontSize: 18, color: star <= f.rating ? '#f59e0b' : '#e0e0e0' }}>★</span>)}
                  </div>
                  <span style={{ fontSize: 12, color: '#bbb' }}>{new Date(f.created_at).toLocaleDateString('en-MY', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
                {f.message && <p style={{ margin: '0 0 10px', fontSize: 14, color: '#555', lineHeight: 1.6 }}>{f.message}</p>}
                {f.image_urls?.length > 0 && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                    {f.image_urls.map((u, i) => (
                      <a key={i} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" style={{ width: 76, height: 76, objectFit: 'cover', borderRadius: 10, border: '1px solid #eee' }} /></a>
                    ))}
                  </div>
                )}

                {confirmId === f.id ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', borderTop: '1px solid #f5f5f5', paddingTop: 10 }}>
                    <span style={{ fontSize: 13, color: '#7a7a82', fontWeight: 600 }}>Delete this feedback?</span>
                    <button onClick={() => handleDelete(f)} disabled={deletingId === f.id}
                      style={{ padding: '6px 14px', borderRadius: 8, border: 'none', background: '#dc2626', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                      {deletingId === f.id ? 'Deleting...' : 'Yes, delete'}
                    </button>
                    <button onClick={() => setConfirmId(null)} disabled={deletingId === f.id}
                      style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff', color: '#333', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div style={{ borderTop: '1px solid #f5f5f5', paddingTop: 10 }}>
                    <button onClick={() => setConfirmId(f.id)}
                      style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 13, fontWeight: 600, cursor: 'pointer', padding: 0 }}>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const card = { background: '#fff', borderRadius: 16, padding: '22px 24px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }