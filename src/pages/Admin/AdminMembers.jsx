import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function AdminMembers() {
  const [members, setMembers] = useState([])
  const [filtered, setFiltered] = useState([])
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  useEffect(() => { loadMembers() }, [])

  useEffect(() => {
    let list = members
    if (search) list = list.filter(m =>
      m.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      m.email?.toLowerCase().includes(search.toLowerCase()) ||
      m.student_id?.toLowerCase().includes(search.toLowerCase())
    )
    if (filterType !== 'all') list = list.filter(m =>
      filterType === 'apu' ? m.user_type === 'apu' : m.user_type === 'external'
    )
    setFiltered(list)
  }, [search, filterType, members])

  async function loadMembers() {
    const { data } = await supabase
      .from('profiles')
      .select('*, user_memberships(status, membership_plans(name, tier))')
      .eq('is_admin', false)
      .order('created_at', { ascending: false })
    setMembers(data ?? [])
    setFiltered(data ?? [])
    setLoading(false)
  }

  const getTier = (m) => m.user_memberships?.[0]?.membership_plans?.tier ?? 'free'
  const tierColor = { free: '#7a7a82', premium: '#ff5a1f', elite: '#f5a623' }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 20 }}>Members</h1>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <input
          placeholder="Search by name, email or student ID..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: '1 1 240px', padding: '11px 14px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, boxSizing: 'border-box' }}
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['all', 'apu', 'external'].map(f => (
            <button key={f} onClick={() => setFilterType(f)} style={{
              padding: '10px 18px', borderRadius: 10, fontWeight: 600, fontSize: 13,
              border: filterType === f ? '2px solid #1a1a1d' : '1px solid #e0e0e0',
              background: filterType === f ? '#1a1a1d' : '#fff',
              color: filterType === f ? '#fff' : '#333',
              cursor: 'pointer', textTransform: 'capitalize',
            }}>
              {f === 'all' ? 'All' : f === 'apu' ? 'APU Students' : 'External'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
          <thead>
            <tr style={{ background: '#f8f8f8', borderBottom: '1px solid #f0f0f0' }}>
              {['Member', 'Type', 'Student ID', 'Tier', 'Joined', 'Actions'].map(h => (
                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: '#7a7a82', textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#aaa' }}>Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#aaa' }}>No members found.</td></tr>
            ) : filtered.map(m => {
              const tier = getTier(m)
              const initials = m.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
              return (
                <tr key={m.id} style={{ borderBottom: '1px solid #f5f5f5', transition: 'background 0.1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                >
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: '50%', background: tierColor[tier] + '22', color: tierColor[tier],
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{initials}</div>
                      <div>
                        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap' }}>{m.full_name}</p>
                        <p style={{ margin: 0, fontSize: 12, color: '#888', whiteSpace: 'nowrap' }}>{m.email}</p>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 20, whiteSpace: 'nowrap',
                      background: m.user_type === 'apu' ? '#e0e7ff' : '#f0fdf4', color: m.user_type === 'apu' ? '#4f46e5' : '#16a34a' }}>
                      {m.user_type === 'apu' ? 'APU Student' : 'External'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 13, color: '#666', whiteSpace: 'nowrap' }}>{m.student_id ?? '—'}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 20, whiteSpace: 'nowrap',
                      background: tierColor[tier] + '22', color: tierColor[tier], textTransform: 'uppercase', letterSpacing: 0.5 }}>{tier}</span>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 13, color: '#888', whiteSpace: 'nowrap' }}>
                    {new Date(m.created_at).toLocaleDateString('en-MY', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <button onClick={() => setSelected(m)} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #e0e0e0', background: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      View
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {selected && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
          onClick={() => setSelected(null)}>
          <div style={{ background: '#fff', borderRadius: 18, padding: 28, width: '100%', maxWidth: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>{selected.full_name}</h2>
            <p style={{ color: '#888', fontSize: 14, marginBottom: 20 }}>{selected.email}</p>

            {[
              ['Type', selected.user_type === 'apu' ? 'APU Student' : 'External'],
              ['Student ID', selected.student_id ?? '—'],
              ['Current Tier', getTier(selected)],
              ['Gender', selected.gender ?? '—'],
              ['Fitness Goal', selected.fitness_goal?.replace('_', ' ') ?? '—'],
              ['Joined', new Date(selected.created_at).toLocaleDateString('en-MY')],
            ].map(([label, val]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f5f5f5' }}>
                <span style={{ color: '#888', fontSize: 14 }}>{label}</span>
                <span style={{ fontWeight: 600, fontSize: 14, textTransform: 'capitalize' }}>{val}</span>
              </div>
            ))}

            <div style={{ marginTop: 18, background: '#f8f8f8', borderRadius: 12, padding: '14px 16px' }}>
              <p style={{ margin: 0, fontSize: 13, color: '#666', lineHeight: 1.6 }}>
                🔒 Membership tiers are assigned by the system based on verified payment — they can't be changed manually here, to keep things secure and fair.
              </p>
            </div>

            <button onClick={() => setSelected(null)} style={{ marginTop: 16, width: '100%', padding: 12, borderRadius: 10, border: '1px solid #e0e0e0', background: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}