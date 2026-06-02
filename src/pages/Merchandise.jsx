import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const CATEGORIES = [
  { key: 'all', label: 'All', icon: '🛍️' },
  { key: 'apparel', label: 'Apparel', icon: '👕' },
  { key: 'footwear', label: 'Footwear', icon: '👟' },
  { key: 'accessories', label: 'Accessories', icon: '🧤' },
  { key: 'supplements', label: 'Supplements', icon: '💊' },
]

const CATEGORY_EMOJI = { apparel: '👕', footwear: '👟', accessories: '🧤', supplements: '💊' }

const money = n => `RM ${Number(n).toFixed(2)}`

export default function Merchandise() {
  const { profile } = useAuth()
  const [tab, setTab] = useState('shop')
  const [items, setItems] = useState([])
  const [zones, setZones] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('all')

  const [cart, setCart] = useState([]) // [{ item, quantity }]
  const [showCheckout, setShowCheckout] = useState(false)
  const [confirmation, setConfirmation] = useState(null)
  const [toast, setToast] = useState(null)

  useEffect(() => { loadAll() }, [profile?.id])

  async function loadAll() {
    const [{ data: m }, { data: z }] = await Promise.all([
      supabase.from('merchandise').select('*').eq('is_active', true).order('category').order('name'),
      supabase.from('delivery_zones').select('*').eq('is_active', true).order('sort_order'),
    ])
    setItems(m ?? [])
    setZones(z ?? [])
    if (profile?.id) await loadOrders()
    setLoading(false)
  }

  async function loadOrders() {
    const { data } = await supabase
      .from('merch_orders')
      .select('*, delivery_zones(name), merch_order_items(*)')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
    setOrders(data ?? [])
  }

  async function cancelOrder(orderId) {
    if (!window.confirm('Cancel this order? This cannot be undone.')) return
    const { error } = await supabase
      .from('merch_orders')
      .update({ status: 'cancelled' })
      .eq('id', orderId)
      .eq('status', 'pending')
    if (!error) {
      showToastMsg('Order cancelled')
      await loadOrders()
    } else {
      showToastMsg('Could not cancel — please contact support')
    }
  }

  function showToastMsg(msg) {
    setToast(msg)
    setTimeout(() => setToast(null), 2500)
  }

  function addToCart(item) {
    setCart(prev => {
      const found = prev.find(c => c.item.id === item.id)
      if (found) {
        return prev.map(c => c.item.id === item.id ? { ...c, quantity: c.quantity + 1 } : c)
      }
      return [...prev, { item, quantity: 1 }]
    })
    showToastMsg(`${item.name} added to cart`)
  }

  function updateQty(id, delta) {
    setCart(prev => prev.flatMap(c => {
      if (c.item.id !== id) return [c]
      const q = c.quantity + delta
      if (q <= 0) return []
      return [{ ...c, quantity: q }]
    }))
  }

  const cartCount = cart.reduce((s, c) => s + c.quantity, 0)
  const subtotal = cart.reduce((s, c) => s + c.quantity * Number(c.item.price), 0)

  const filtered = category === 'all' ? items : items.filter(i => i.category === category)

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 16px', position: 'relative' }}>
      {toast && <div style={toastStyle}>{toast}</div>}

      {/* Coming Soon overlay — real store sits blurred behind this during launch trial */}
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
            Our gym store is almost ready. Gear, apparel and supplements will be available to order shortly — stay tuned!
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Gym Store</h1>
          <p style={{ color: '#888', fontSize: 14, marginTop: 4 }}>Gear, apparel and supplements — delivered or pick up on campus.</p>
        </div>
        {tab === 'shop' && (
          <button onClick={() => cartCount > 0 && setShowCheckout(true)} style={{
            position: 'relative', padding: '11px 20px', borderRadius: 12, border: 'none',
            background: cartCount > 0 ? '#111' : '#e0e0e0', color: cartCount > 0 ? '#fff' : '#999',
            fontWeight: 700, fontSize: 14, cursor: cartCount > 0 ? 'pointer' : 'default',
          }}>
            🛒 Cart{cartCount > 0 ? ` · ${cartCount}` : ''}
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {[{ key: 'shop', label: 'Shop' }, { key: 'orders', label: `My Orders${orders.length ? ` (${orders.length})` : ''}` }].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            padding: '10px 22px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 14, cursor: 'pointer',
            background: tab === t.key ? '#111' : '#fff', color: tab === t.key ? '#fff' : '#888',
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
          }}>{t.label}</button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: '#aaa' }}>Loading store...</p>
      ) : tab === 'orders' ? (
        <MyOrders orders={orders} onCancel={cancelOrder} />
      ) : (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 22, flexWrap: 'wrap' }}>
            {CATEGORIES.map(c => (
              <button key={c.key} onClick={() => setCategory(c.key)} style={{
                padding: '8px 16px', borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                border: category === c.key ? '2px solid #111' : '1px solid #e0e0e0',
                background: category === c.key ? '#111' : '#fff', color: category === c.key ? '#fff' : '#555',
              }}>{c.icon} {c.label}</button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 18 }}>
            {filtered.map(item => {
              const inCart = cart.find(c => c.item.id === item.id)?.quantity ?? 0
              return (
                <div key={item.id} style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ height: 150, background: 'linear-gradient(135deg, #faf5ff, #f0f0f0)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52 }}>
                    {item.image_url
                      ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : (CATEGORY_EMOJI[item.category] ?? '🛍️')}
                  </div>
                  <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <h3 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700 }}>{item.name}</h3>
                    <p style={{ margin: '0 0 12px', fontSize: 12, color: '#888', lineHeight: 1.5, flex: 1 }}>{item.description}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <span style={{ fontSize: 18, fontWeight: 800, color: '#111' }}>{money(item.price)}</span>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a' }}>
                        ✓ In Stock
                      </span>
                    </div>
                    <button onClick={() => addToCart(item)} style={{
                      width: '100%', padding: '10px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: 13,
                      cursor: 'pointer', background: '#aa3bff', color: '#fff',
                    }}>
                      {inCart ? `In cart (${inCart}) · Add more` : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {showCheckout && (
        <CheckoutModal
          cart={cart} subtotal={subtotal} zones={zones} profile={profile}
          onClose={() => setShowCheckout(false)}
          updateQty={updateQty}
          onPlaced={async (conf) => {
            setConfirmation(conf)
            setCart([])
            setShowCheckout(false)
            await loadAll()
          }}
        />
      )}

      {confirmation && <ConfirmationModal conf={confirmation} onClose={() => { setConfirmation(null); setTab('orders') }} />}
    </div>
  )
}

function CheckoutModal({ cart, subtotal, zones, profile, onClose, updateQty, onPlaced }) {
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? '')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [payment, setPayment] = useState('cash')
  const [placing, setPlacing] = useState(false)

  const zone = zones.find(z => z.id === zoneId)
  const deliveryFee = Number(zone?.fee ?? 0)
  const total = subtotal + deliveryFee
  const isPickup = zone?.is_pickup

  async function placeOrder() {
    if (!zone) return
    if (!isPickup && !address.trim()) { alert('Please enter your delivery address.'); return }
    if (!phone.trim()) { alert('Please enter a contact number so we can reach you.'); return }
    setPlacing(true)

    const { data: order, error } = await supabase.from('merch_orders').insert({
      user_id: profile.id,
      delivery_zone_id: zone.id,
      delivery_method: isPickup ? 'pickup' : 'delivery',
      delivery_address: isPickup ? null : address.trim(),
      contact_phone: phone.trim(),
      subtotal,
      delivery_fee: deliveryFee,
      total,
      payment_method: payment,
      payment_status: 'pending',
      status: 'pending',
      estimated_time: zone.estimated_time,
    }).select().single()

    if (error || !order) { alert('Could not place order. Please try again.'); setPlacing(false); return }

    await supabase.from('merch_order_items').insert(
      cart.map(c => ({
        order_id: order.id,
        merch_id: c.item.id,
        item_name: c.item.name,
        quantity: c.quantity,
        unit_price: Number(c.item.price),
      }))
    )

    setPlacing(false)
    onPlaced({ order, zone, payment, total })
  }

  return (
    <div style={overlay} onClick={onClose}>
      <div style={modal} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h2 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>Checkout</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#aaa' }}>×</button>
        </div>

        <div style={{ marginBottom: 20 }}>
          {cart.map(c => (
            <div key={c.item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{c.item.name}</p>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#888' }}>{money(c.item.price)} each</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button onClick={() => updateQty(c.item.id, -1)} style={qtyBtn}>−</button>
                <span style={{ fontSize: 14, fontWeight: 700, minWidth: 18, textAlign: 'center' }}>{c.quantity}</span>
                <button onClick={() => updateQty(c.item.id, 1)} style={qtyBtn}>+</button>
                <span style={{ fontSize: 14, fontWeight: 700, minWidth: 70, textAlign: 'right' }}>{money(c.quantity * c.item.price)}</span>
              </div>
            </div>
          ))}
        </div>

        <p style={sectionLabel}>Delivery Method</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 }}>
          {zones.map(z => (
            <label key={z.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', borderRadius: 10, cursor: 'pointer',
              border: zoneId === z.id ? '2px solid #aa3bff' : '1px solid #e0e0e0',
              background: zoneId === z.id ? '#faf5ff' : '#fff',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input type="radio" checked={zoneId === z.id} onChange={() => setZoneId(z.id)} />
                <div>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{z.is_pickup ? '🏫 ' : '🚚 '}{z.name}</p>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#16a34a', fontWeight: 600 }}>🕐 {z.estimated_time}</p>
                </div>
              </div>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{Number(z.fee) === 0 ? 'Free' : money(z.fee)}</span>
            </label>
          ))}
        </div>

        {!isPickup && (
          <div style={{ marginBottom: 14 }}>
            <p style={sectionLabel}>Delivery Address</p>
            <textarea value={address} onChange={e => setAddress(e.target.value)} rows={2}
              placeholder="Building / unit number, area..."
              style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical' }} />
          </div>
        )}

        <div style={{ marginBottom: 18 }}>
          <p style={sectionLabel}>Contact Number</p>
          <input value={phone} onChange={e => setPhone(e.target.value)}
            placeholder="e.g. 012-345 6789"
            style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, boxSizing: 'border-box' }} />
          <p style={{ fontSize: 12, color: '#888', margin: '6px 0 0' }}>
            The courier will use this to notify you when your order arrives.
          </p>
        </div>

        <p style={sectionLabel}>Payment Method</p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          {[
            { key: 'cash', label: '💵 Cash', sub: isPickup ? 'At counter' : 'On delivery' },
            { key: 'qr', label: '📱 QR Pay', sub: 'DuitNow / TNG' },
            { key: 'card', label: '💳 Card', sub: 'Visa / Master' },
          ].map(p => (
            <button key={p.key} onClick={() => setPayment(p.key)} style={{
              flex: 1, padding: '12px 8px', borderRadius: 10, cursor: 'pointer', textAlign: 'center',
              border: payment === p.key ? '2px solid #aa3bff' : '1px solid #e0e0e0',
              background: payment === p.key ? '#faf5ff' : '#fff',
            }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{p.label}</p>
              <p style={{ margin: '2px 0 0', fontSize: 11, color: '#888' }}>{p.sub}</p>
            </button>
          ))}
        </div>
        {payment !== 'cash' && (
          <p style={{ fontSize: 12, color: '#7c3aed', background: '#faf5ff', padding: '8px 12px', borderRadius: 8, margin: '0 0 18px' }}>
            You'll complete {payment === 'qr' ? 'QR' : 'card'} payment at secure checkout — coming soon. Your order is reserved now.
          </p>
        )}

        <div style={{ background: '#f8f8f8', borderRadius: 12, padding: '14px 16px', marginBottom: 18 }}>
          <Row label="Subtotal" value={money(subtotal)} />
          <Row label={`Delivery${zone ? ` · ${zone.name.split('(')[0].trim()}` : ''}`} value={deliveryFee === 0 ? 'Free' : money(deliveryFee)} />
          <div style={{ borderTop: '1px solid #e0e0e0', margin: '8px 0' }} />
          <Row label="Total" value={money(total)} bold />
        </div>

        <button onClick={placeOrder} disabled={placing} style={{
          width: '100%', padding: '15px', borderRadius: 12, border: 'none', fontWeight: 700, fontSize: 15,
          background: placing ? '#e0e0e0' : '#111', color: placing ? '#aaa' : '#fff', cursor: placing ? 'not-allowed' : 'pointer',
        }}>
          {placing ? 'Placing order...' : `Place Order · ${money(total)}`}
        </button>
      </div>
    </div>
  )
}

function ConfirmationModal({ conf, onClose }) {
  const { zone, payment, total } = conf
  const payNote = payment === 'cash'
    ? (zone.is_pickup ? 'Pay cash at the gym counter when you collect.' : 'Pay cash to the courier on delivery.')
    : payment === 'qr' ? 'QR payment (DuitNow / TNG) will be available at secure checkout soon.'
    : 'Card payment will be available at secure checkout soon.'

  return (
    <div style={overlay} onClick={onClose}>
      <div style={{ ...modal, maxWidth: 440, textAlign: 'center' }} onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 52, marginBottom: 10 }}>✅</div>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 6px' }}>Order Placed!</h2>
        <p style={{ color: '#888', fontSize: 14, margin: '0 0 20px' }}>Total {money(total)}</p>
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '14px 16px', marginBottom: 14 }}>
          <p style={{ margin: 0, fontSize: 13, color: '#16a34a', fontWeight: 700 }}>🕐 {zone.is_pickup ? 'Ready for pickup' : 'Estimated delivery'}</p>
          <p style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 700, color: '#111' }}>{zone.estimated_time}</p>
        </div>
        <p style={{ fontSize: 13, color: '#666', marginBottom: 22 }}>{payNote}</p>
        <button onClick={onClose} style={{ width: '100%', padding: '13px', borderRadius: 12, border: 'none', background: '#111', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
          View My Orders
        </button>
      </div>
    </div>
  )
}

function MyOrders({ orders, onCancel }) {
  if (orders.length === 0) return (
    <div style={{ background: '#fff', borderRadius: 14, padding: '60px 32px', textAlign: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
      <p style={{ fontSize: 36, marginBottom: 12 }}>📦</p>
      <p style={{ color: '#888', fontSize: 15 }}>You haven't ordered anything yet.</p>
    </div>
  )

  const STATUS = {
    pending: { label: 'Pending', bg: '#fff8e1', color: '#f59e0b' },
    preparing: { label: 'Preparing', bg: '#e0e7ff', color: '#4f46e5' },
    ready: { label: 'Ready for Pickup', bg: '#f0fdf4', color: '#16a34a' },
    out_for_delivery: { label: 'Out for Delivery', bg: '#e0f2fe', color: '#0284c7' },
    completed: { label: 'Completed', bg: '#f0fdf4', color: '#16a34a' },
    cancelled: { label: 'Cancelled', bg: '#fff0f0', color: '#dc2626' },
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {orders.map(o => {
        const s = STATUS[o.status] ?? STATUS.pending
        return (
          <div key={o.id} style={{ background: '#fff', borderRadius: 14, padding: '18px 22px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <p style={{ margin: 0, fontSize: 12, color: '#bbb' }}>
                  {new Date(o.created_at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })} · #{o.id.slice(0, 8)}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#16a34a', fontWeight: 600 }}>🕐 {o.estimated_time}</p>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 20, background: s.bg, color: s.color }}>{s.label}</span>
            </div>
            <div style={{ marginBottom: 12 }}>
              {o.merch_order_items?.map(it => (
                <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '3px 0' }}>
                  <span style={{ color: '#555' }}>{it.quantity}× {it.item_name}</span>
                  <span style={{ color: '#888' }}>{money(it.quantity * it.unit_price)}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
              <span style={{ fontSize: 12, color: '#888' }}>
                {o.delivery_method === 'pickup' ? '🏫 Pickup' : '🚚 Delivery'} · {o.payment_method === 'cash' ? 'Cash' : o.payment_method === 'qr' ? 'QR Pay' : 'Card'}
                {' · '}{o.payment_status === 'paid' ? '✓ Paid' : 'Unpaid'}
              </span>
              <span style={{ fontSize: 16, fontWeight: 800 }}>{money(o.total)}</span>
            </div>

            {o.status === 'pending' && (
              <button onClick={() => onCancel(o.id)} style={{
                marginTop: 12, width: '100%', padding: '10px', borderRadius: 10,
                border: '1px solid #fee2e2', background: '#fff', color: '#dc2626',
                fontWeight: 700, fontSize: 13, cursor: 'pointer',
              }}>
                Cancel Order
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

const Row = ({ label, value, bold }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
    <span style={{ fontSize: bold ? 15 : 13, color: bold ? '#111' : '#888', fontWeight: bold ? 700 : 500 }}>{label}</span>
    <span style={{ fontSize: bold ? 16 : 13, color: '#111', fontWeight: bold ? 800 : 600 }}>{value}</span>
  </div>
)

const overlay = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: 16 }
const modal = { background: '#fff', borderRadius: 18, padding: '24px', maxWidth: 520, width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 12px 48px rgba(0,0,0,0.2)' }
const qtyBtn = { width: 26, height: 26, borderRadius: 7, border: '1px solid #e0e0e0', background: '#fff', cursor: 'pointer', fontSize: 16, fontWeight: 700, lineHeight: 1, color: '#555' }
const sectionLabel = { fontSize: 12, fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: 0.5, margin: '0 0 10px' }
const toastStyle = { position: 'fixed', top: 24, right: 24, zIndex: 1300, background: '#111', color: '#fff', padding: '12px 24px', borderRadius: 10, fontWeight: 700, fontSize: 14, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }