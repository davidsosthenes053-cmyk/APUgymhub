import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function AdminMemberships() {
  const [memberships, setMemberships] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase
      .from('user_memberships')
      .select('*, profiles(full_name, email, student_id, is_admin), membership_plans(name, tier, price_monthly)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
    const members = (data ?? []).filter(m => m.profiles && !m.profiles.is_admin)
    setMemberships(members)
    setLoading(false)
  }

  const filtered = filter === 'all' ? memberships : memberships.filter(m => m.membership_plans?.tier === filter)
  const tierColor = { free: '#7a7a82', premium: '#ff5a1f', elite: '#f5a623' }

  const summary = {
    free: memberships.filter(m => m.membership_plans?.tier === 'free').length,
    premium: memberships.filter(m => m.membership_plans?.tier === 'premium').length,
    elite: memberships.filter(m => m.membership_plans?.tier === 'elite').length,
  }

  const monthlyRevenue = memberships.reduce((t, m) => t + (m.membership_plans?.price_monthly ?? 0), 0)

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 20 }}>Memberships</h1>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Monthly Revenue', value: `RM ${monthlyRevenue}`, color: '#16a34a' },
          { label: 'Free Members', value: summary.free, color: '#7a7a82' },
          { label: 'Premium', value: summary.premium, color: '#ff5a1f' },
          { label: 'Elite', value: summary.elite, color: '#f5a623' },
        ].map(s => (
          <div key={s.label} style={{
            background: '#fff', borderRadius: 16, padding: '18px 20px',
            boxShadow: '0 2px 12px rgba(0,0,0,0.06)', borderTop: `3px solid ${s.color}`,
          }}>
            <p style={{ color: '#888', fontSize: 12, margin: '0 0 6px', textTransform: 'uppercase', letterSpacing: 0.5 }}>{s.label}</p>
            <h2 style={{ fontSize: 26, fontWeight: 800, margin: 0, color: s.color }}>{s.value}</h2>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {['all', 'free', 'premium', 'elite'].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            padding: '8px 18px', borderRadius: 10, fontWeight: 600, fontSize: 13,
            border: filter === f ? `2px solid ${tierColor[f] ?? '#1a1a1d'}` : '1px solid #e0e0e0',
            background: filter === f ? (tierColor[f] ?? '#1a1a1d') : '#fff',
            color: filter === f ? '#fff' : '#333',
            cursor: 'pointer', textTransform: 'capitalize',
          }}>
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.06)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
          <thead>
            <tr style={{ background: '#f8f8f8' }}>
              {['Member', 'Plan', 'Price/mo', 'Since', 'Welcome Pack'].map(h => (
                <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: '#7a7a82', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: 32, textAlign: 'center', color: '#aaa' }}>Loading...</td></tr>
            ) : filtered.map(m => {
              const tier = m.membership_plans?.tier
              return (
                <tr key={m.id} style={{ borderBottom: '1px solid #f5f5f5' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <p style={{ margin: 0, fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap' }}>{m.profiles?.full_name}</p>
                    <p style={{ margin: 0, fontSize: 12, color: '#888', whiteSpace: 'nowrap' }}>{m.profiles?.email}</p>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{
                      fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 20,
                      background: tierColor[tier] + '22', color: tierColor[tier],
                      textTransform: 'uppercase', whiteSpace: 'nowrap',
                    }}>
                      {m.membership_plans?.name}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {m.membership_plans?.price_monthly > 0 ? `RM ${m.membership_plans.price_monthly}` : 'Free'}
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 13, color: '#888', whiteSpace: 'nowrap' }}>
                    {new Date(m.created_at).toLocaleDateString('en-MY', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    {tier === 'elite' ? (
                      <span style={{
                        fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 20,
                        background: m.welcome_pack_sent ? '#f0fdf4' : '#fff8e1',
                        color: m.welcome_pack_sent ? '#16a34a' : '#f59e0b', whiteSpace: 'nowrap',
                      }}>
                        {m.welcome_pack_sent ? '✓ Sent' : '⏳ Pending'}
                      </span>
                    ) : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}