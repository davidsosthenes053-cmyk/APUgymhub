import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'

export default function AdminContacts() {
  const { profile } = useAuth()
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', role: '', email: '', phone: '', available_hours: '' })

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('support_contacts').select('*').order('created_at', { ascending: false })
    setContacts(data ?? [])
    setLoading(false)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!form.name || !form.role) return
    setSaving(true)
    await supabase.from('support_contacts').insert({ ...form, created_by: profile.id })
    setForm({ name: '', role: '', email: '', phone: '', available_hours: '' })
    setShowForm(false)
    await load()
    setSaving(false)
  }

  async function handleDelete(id) {
    await supabase.from('support_contacts').delete().eq('id', id)
    setContacts(prev => prev.filter(c => c.id !== id))
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>Support Contacts</h1>
          <p style={{ color: '#888', fontSize: 14, marginTop: 4 }}>These contacts appear in the member Help Center.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{ padding: '10px 20px', background: showForm ? '#1a1a1d' : '#ff5a1f', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
          {showForm ? 'Cancel' : '+ Add Contact'}
        </button>
      </div>

      {showForm && (
        <div style={card}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>New Contact</h2>
          <form onSubmit={handleSave}>
            {[
              { label: 'Full Name', field: 'name', required: true },
              { label: 'Role / Title', field: 'role', required: true },
              { label: 'Email', field: 'email' },
              { label: 'Phone', field: 'phone' },
              { label: 'Available Hours (e.g. Mon–Fri, 9AM–6PM)', field: 'available_hours' },
            ].map(({ label, field, required }) => (
              <div key={field} style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4, fontWeight: 600 }}>
                  {label} {required && <span style={{ color: '#dc2626' }}>*</span>}
                </label>
                <input value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} required={required} style={input} />
              </div>
            ))}
            <button type="submit" disabled={saving} style={primaryBtn}>{saving ? 'Saving...' : 'Save Contact'}</button>
          </form>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: showForm ? 20 : 0 }}>
        {loading ? <p style={{ color: '#aaa' }}>Loading...</p>
          : contacts.length === 0 ? <p style={{ color: '#aaa' }}>No contacts added yet.</p>
          : contacts.map(c => (
            <div key={c.id} style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 220px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#fff1ea', color: '#ff5a1f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                    {c.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: 15 }}>{c.name}</p>
                    <p style={{ margin: 0, fontSize: 13, color: '#888' }}>{c.role}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 8 }}>
                  {c.email && <span style={{ fontSize: 13, color: '#555' }}>📧 {c.email}</span>}
                  {c.phone && <span style={{ fontSize: 13, color: '#555' }}>📞 {c.phone}</span>}
                  {c.available_hours && <span style={{ fontSize: 13, color: '#555' }}>🕐 {c.available_hours}</span>}
                </div>
              </div>
              <button onClick={() => handleDelete(c.id)} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #fff0f0', background: '#fff', color: '#dc2626', fontSize: 13, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}>
                Remove
              </button>
            </div>
          ))}
      </div>
    </div>
  )
}

const card = { background: '#fff', borderRadius: 16, padding: '20px 22px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }
const input = { width: '100%', padding: '11px 13px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, boxSizing: 'border-box' }
const primaryBtn = { padding: '11px 24px', background: '#ff5a1f', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer' }