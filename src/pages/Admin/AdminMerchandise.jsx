import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

const money = n => `RM ${Number(n).toFixed(2)}`
const CATEGORIES = ['apparel', 'footwear', 'accessories', 'supplements']

const ORDER_STATUSES = ['pending', 'preparing', 'ready', 'out_for_delivery', 'completed', 'cancelled']
const STATUS_LABEL = {
  pending: 'Pending', preparing: 'Preparing', ready: 'Ready for Pickup',
  out_for_delivery: 'Out for Delivery', completed: 'Completed', cancelled: 'Cancelled',
}

export default function AdminMerchandise() {
  const [tab, setTab] = useState('products')
  const [items, setItems] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const blank = { name: '', description: '', category: 'apparel', price: '', stock: '', image_url: '', is_active: true }
  const [form, setForm] = useState(blank)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    const [{ data: m }, { data: o }] = await Promise.all([
      supabase.from('merchandise').select('*').order('category').order('name'),
      supabase.from('merch_orders').select('*, profiles(full_name), delivery_zones(name), merch_order_items(*)').order('created_at', { ascending: false }),
    ])
    setItems(m ?? [])
    setOrders(o ?? [])
    setLoading(false)
  }

  function openNew() { setEditing(null); setForm(blank); setShowForm(true) }
  function openEdit(it) {
    setEditing(it.id)
    setForm({ name: it.name, description: it.description ?? '', category: it.category, price: String(it.price), stock: String(it.stock), image_url: it.image_url ?? '', is_active: it.is_active })
    setShowForm(true)
  }

  async function save(e) {
    e.preventDefault()
    if (!form.name || form.price === '') return
    setSaving(true)
    const payload = {
      name: form.name, description: form.description, category: form.category,
      price: Number(form.price), stock: Number(form.stock || 0),
      image_url: form.image_url || null, is_active: form.is_active,
    }
    if (editing) await supabase.from('merchandise').update(payload).eq('id', editing)
    else await supabase.from('merchandise').insert(payload)
    setShowForm(false); setForm(blank); setEditing(null)
    await loadAll(); setSaving(false)
  }

  async function toggleActive(it) {
    await supabase.from('merchandise').update({ is_active: !it.is_active }).eq('id', it.id)
    setItems(prev => prev.map(p => p.id === it.id ? { ...p, is_active: !p.is_active } : p))
  }

  async function updateOrderStatus(id, status) {
    await supabase.from('merch_orders').update({ status }).eq('id', id)
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o))
  }

  async function markPaid(id) {
    await supabase.from('merch_orders').update({ payment_status: 'paid' }).eq('id', id)
    setOrders(prev => prev.map(o => o.id === id ? { ...o, payment_status: 'paid' } : o))
  }

  const lowStock = items.filter(i => i.is_active && i.stock < 6).length

  return (
    <div style={{ maxWidth: 920, margin: '0 auto', position: 'relative', minHeight: '70vh' }}>

      {/* Coming Soon overlay — admin store sits blurred behind this during launch trial */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 50,
        display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 120,
        backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)',
        background: 'rgba(245,245,245,0.55)', borderRadius: 16,
      }}>
        <div style={{
          textAlign: 'center', background: '#fff', padding: '36px 40px', borderRadius: 18,
          boxShadow: '0 12px 48px rgba(0,0,0,0.15)', maxWidth: 420, margin: 16,
        }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🛍️</div>
          <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 8px' }}>Store Coming Soon</h2>
          <p style={{ fontSize: 14, color: '#666', lineHeight: 1.6, margin: 0 }}>
            The gym store is hidden from members during the launch trial. It goes live once payments are connected.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
        {[{ k: 'products', l: `Products (${items.length})` }, { k: 'orders', l: `Orders (${orders.length})` }].map(t => (
          <button key={t.k} onClick={() => setTab(t.k)} style={{
            padding: '10px 22px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 14, cursor: 'pointer',
            background: tab === t.k ? '#111' : '#fff', color: tab === t.k ? '#fff' : '#888', boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
          }}>{t.l}</button>
        ))}
      </div>

      {tab === 'products' && lowStock > 0 && (
        <div style={{ background: '#fff8e1', border: '1px solid #fde68a', borderRadius: 10, padding: '10px 16px', marginBottom: 16 }}>
          <p style={{ margin: 0, fontSize: 13, color: '#b45309', fontWeight: 600 }}>⚠️ {lowStock} product{lowStock > 1 ? 's' : ''} running low on stock.</p>
        </div>
      )}

      {loading ? <p style={{ color: '#aaa' }}>Loading...</p> : tab === 'products' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map(it => (
            <div key={it.id} style={{ ...card, display: 'flex', alignItems: 'center', gap: 16, opacity: it.is_active ? 1 : 0.55 }}>
              <div style={{ width: 52, height: 52, borderRadius: 10, background: '#faf5ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>
                {it.image_url ? <img src={it.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 10 }} /> : '🛍️'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{it.name}</p>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#888', textTransform: 'capitalize' }}>{it.category} · {money(it.price)}</p>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 20,
                background: it.stock === 0 ? '#fff0f0' : it.stock < 6 ? '#fff8e1' : '#f0fdf4',
                color: it.stock === 0 ? '#dc2626' : it.stock < 6 ? '#f59e0b' : '#16a34a' }}>
                {it.stock} in stock
              </span>
              <button onClick={() => toggleActive(it)} style={{ ...ghostBtn, color: it.is_active ? '#888' : '#16a34a' }}>
                {it.is_active ? 'Hide' : 'Show'}
              </button>
              <button onClick={() => openEdit(it)} style={ghostBtn}>Edit</button>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {orders.length === 0 ? <p style={{ color: '#aaa' }}>No orders yet.</p> : orders.map(o => (
            <div key={o.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                <div>
                  <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{o.profiles?.full_name ?? 'Member'}</p>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#bbb' }}>
                    {new Date(o.created_at).toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · #{o.id.slice(0, 8)}
                  </p>
                </div>
                <span style={{ fontSize: 16, fontWeight: 800 }}>{money(o.total)}</span>
              </div>

              <div style={{ background: '#f8f8f8', borderRadius: 10, padding: '10px 14px', marginBottom: 12 }}>
                {o.merch_order_items?.map(it => (
                  <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '2px 0' }}>
                    <span style={{ color: '#555' }}>{it.quantity}× {it.item_name}</span>
                    <span style={{ color: '#888' }}>{money(it.quantity * it.unit_price)}</span>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: 13, color: '#666', marginBottom: 12, lineHeight: 1.7 }}>
                {o.delivery_method === 'pickup' ? '🏫 Pickup at counter' : `🚚 ${o.delivery_zones?.name ?? 'Delivery'}`}
                {o.delivery_address && <> · {o.delivery_address}</>}<br />
                🕐 {o.estimated_time} · 💳 {o.payment_method === 'cash' ? 'Cash' : o.payment_method === 'qr' ? 'QR Pay' : 'Card'}
                {' · '}
                <span style={{ fontWeight: 700, color: o.payment_status === 'paid' ? '#16a34a' : '#dc2626' }}>
                  {o.payment_status === 'paid' ? 'Paid' : 'Unpaid'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <select value={o.status} onChange={e => updateOrderStatus(o.id, e.target.value)} style={{
                  padding: '8px 12px', borderRadius: 8, border: '1px solid #e0e0e0', fontSize: 13, fontWeight: 600, cursor: 'pointer',
                }}>
                  {ORDER_STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
                {o.payment_status !== 'paid' && (
                  <button onClick={() => markPaid(o.id)} style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                    Mark as Paid
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div style={overlay} onClick={() => setShowForm(false)}>
          <div style={modal} onClick={e => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 18 }}>{editing ? 'Edit Product' : 'New Product'}</h2>
            <form onSubmit={save}>
              <Field label="Name *"><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required style={input} /></Field>
              <Field label="Description"><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} style={{ ...input, resize: 'vertical', fontFamily: 'inherit' }} /></Field>
              <div style={{ display: 'flex', gap: 12 }}>
                <Field label="Category" flex>
                  <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} style={input}>
                    {CATEGORIES.map(c => <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Price (RM) *" flex><input type="number" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} required style={input} /></Field>
                <Field label="Stock *" flex><input type="number" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} required style={input} /></Field>
              </div>
              <Field label="Image URL (optional)"><input value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." style={input} /></Field>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, margin: '8px 0 20px', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                Active (visible in store)
              </label>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" onClick={() => setShowForm(false)} style={{ ...ghostBtn, flex: 1, padding: '12px', border: '1px solid #e0e0e0' }}>Cancel</button>
                <button type="submit" disabled={saving} style={{ ...primaryBtn, flex: 1 }}>{saving ? 'Saving...' : 'Save Product'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

const Field = ({ label, children, flex }) => (
  <div style={{ marginBottom: 14, flex: flex ? 1 : undefined }}>
    <label style={{ fontSize: 12, color: '#888', fontWeight: 600, display: 'block', marginBottom: 5 }}>{label}</label>
    {children}
  </div>
)

const card = { background: '#fff', borderRadius: 14, padding: '16px 20px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }
const input = { width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, boxSizing: 'border-box' }
const primaryBtn = { padding: '11px 22px', background: '#111', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer' }
const ghostBtn = { padding: '8px 16px', borderRadius: 8, border: 'none', background: '#f5f5f5', color: '#555', fontSize: 13, fontWeight: 600, cursor: 'pointer' }
const overlay = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: 16 }
const modal = { background: '#fff', borderRadius: 18, padding: 24, maxWidth: 560, width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 12px 48px rgba(0,0,0,0.2)' }