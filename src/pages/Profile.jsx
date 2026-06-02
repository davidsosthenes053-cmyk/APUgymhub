import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

function validatePassword(pw) {
  if (pw.length < 8) return 'Password must be at least 8 characters.'
  if (!/[a-z]/.test(pw)) return 'Password must include a lowercase letter.'
  if (!/[A-Z]/.test(pw)) return 'Password must include an uppercase letter.'
  if (!/[0-9]/.test(pw)) return 'Password must include a number.'
  return null
}

function PwField(props) {
  const [show, setShow] = useState(false)
  return (
    <div style={{ position: 'relative', marginBottom: 12 }}>
      <input {...props} type={show ? 'text' : 'password'}
        style={{ width: '100%', padding: '11px 42px 11px 13px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, boxSizing: 'border-box', outline: 'none' }} />
      <button type="button" onClick={() => setShow(s => !s)} aria-label="Toggle password"
        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 15, padding: 4 }}>
        {show ? '🙈' : '👁️'}
      </button>
    </div>
  )
}

export default function Profile() {
  const { profile, tier, loadProfile, user } = useAuth()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [upgradeMsg, setUpgradeMsg] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    date_of_birth: profile?.date_of_birth ?? '',
    gender: profile?.gender ?? '',
    height_cm: profile?.height_cm ?? '',
    weight_kg: profile?.weight_kg ?? '',
    fitness_goal: profile?.fitness_goal ?? '',
  })

  // ---- Change password state ----
  const [showPwForm, setShowPwForm] = useState(false)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwError, setPwError] = useState('')
  const [pwDone, setPwDone] = useState(false)
  const [pwSaving, setPwSaving] = useState(false)

  const set = f => e => setForm({ ...form, [f]: e.target.value })
  const setPwField = f => e => setPw({ ...pw, [f]: e.target.value })

  async function handleSave() {
    setSaving(true)
    const { error } = await supabase.from('profiles').update(form).eq('id', profile.id)
    if (!error) { await loadProfile(profile.id); setEditing(false) }
    setSaving(false)
  }

  async function handleChangePassword() {
    setPwError(''); setPwDone(false)

    if (!pw.current) return setPwError('Enter your current password.')
    const vErr = validatePassword(pw.next)
    if (vErr) return setPwError(vErr)
    if (pw.next !== pw.confirm) return setPwError('New passwords do not match.')
    if (pw.next === pw.current) return setPwError('New password must be different from your current one.')

    setPwSaving(true)

    // Step 1: verify the current password by re-authenticating
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: user?.email ?? profile?.email,
      password: pw.current,
    })
    if (signInErr) {
      setPwSaving(false)
      return setPwError('Your current password is incorrect.')
    }

    // Step 2: update to the new password
    const { error: updateErr } = await supabase.auth.updateUser({ password: pw.next })
    setPwSaving(false)
    if (updateErr) {
      return setPwError(updateErr.message)
    }

    setPwDone(true)
    setPw({ current: '', next: '', confirm: '' })
    setShowPwForm(false)
    setTimeout(() => setPwDone(false), 4000)
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    navigate('/')
  }

  const tierColors = { free: '#7a7a82', premium: '#ff5a1f', elite: '#f5a623' }
  const tierColor = tierColors[tier] ?? '#7a7a82'
  const initials = profile?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() ?? 'U'

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <div style={{ ...card, textAlign: 'center', marginBottom: 20 }}>
        <div style={{ width: 72, height: 72, borderRadius: '50%', background: tierColor + '22', color: tierColor,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800, margin: '0 auto 12px' }}>
          {initials}
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 4px' }}>{profile?.full_name}</h2>
        <p style={{ color: '#7a7a82', fontSize: 14, margin: '0 0 10px' }}>{profile?.email}</p>
        <span style={{ background: tierColor + '22', color: tierColor, padding: '4px 14px', borderRadius: 20,
          fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>
          {tier} member
        </span>
        {profile?.student_id && <p style={{ color: '#aaa', fontSize: 13, marginTop: 8 }}>Student ID: {profile.student_id}</p>}
      </div>

      <div style={{ ...card, marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Personal Info</h2>
          <button onClick={() => setEditing(!editing)} style={linkBtn}>{editing ? 'Cancel' : 'Edit'}</button>
        </div>

        {editing ? (
          <div>
            {[
              { label: 'Full Name', field: 'full_name', type: 'text' },
              { label: 'Phone', field: 'phone', type: 'tel' },
              { label: 'Date of Birth', field: 'date_of_birth', type: 'date' },
              { label: 'Height (cm)', field: 'height_cm', type: 'number' },
              { label: 'Weight (kg)', field: 'weight_kg', type: 'number' },
            ].map(({ label, field, type }) => (
              <div key={field} style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, color: '#7a7a82', display: 'block', marginBottom: 4 }}>{label}</label>
                <input type={type} value={form[field]} onChange={set(field)} style={input} />
              </div>
            ))}
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: '#7a7a82', display: 'block', marginBottom: 4 }}>Gender</label>
              <select value={form.gender} onChange={set('gender')} style={input}>
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, color: '#7a7a82', display: 'block', marginBottom: 4 }}>Fitness Goal</label>
              <select value={form.fitness_goal} onChange={set('fitness_goal')} style={input}>
                <option value="">Select a goal</option>
                <option value="weight_loss">Weight Loss</option>
                <option value="bulking">Bulking</option>
                <option value="muscle_gain">Muscle Gain</option>
                <option value="cardio">Cardio</option>
                <option value="kegel">Kegel</option>
                <option value="yoga">Yoga</option>
              </select>
            </div>
            <button onClick={handleSave} disabled={saving} style={primaryBtn}>{saving ? 'Saving...' : 'Save Changes'}</button>
          </div>
        ) : (
          <div>
            {[
              ['Phone', profile?.phone],
              ['Date of Birth', profile?.date_of_birth],
              ['Gender', profile?.gender],
              ['Height', profile?.height_cm ? `${profile.height_cm} cm` : null],
              ['Weight', profile?.weight_kg ? `${profile.weight_kg} kg` : null],
              ['Fitness Goal', profile?.fitness_goal?.replace('_', ' ')],
            ].map(([label, value]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f5f5f5' }}>
                <span style={{ color: '#7a7a82', fontSize: 14 }}>{label}</span>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{value || '—'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ---- Change Password ---- */}
      <div style={{ ...card, marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showPwForm ? 16 : 0 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Password</h2>
          <button onClick={() => { setShowPwForm(!showPwForm); setPwError(''); setPw({ current: '', next: '', confirm: '' }) }} style={linkBtn}>
            {showPwForm ? 'Cancel' : 'Change'}
          </button>
        </div>

        {pwDone && (
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '11px 14px', marginTop: 12 }}>
            <p style={{ margin: 0, color: '#16a34a', fontWeight: 600, fontSize: 14 }}>✓ Password updated successfully.</p>
          </div>
        )}

        {showPwForm && (
          <div>
            {pwError && (
              <div style={{ background: '#fff0f0', color: '#dc2626', padding: '10px 13px', borderRadius: 10, marginBottom: 12, fontSize: 13, fontWeight: 600 }}>
                {pwError}
              </div>
            )}
            <PwField placeholder="Current password" value={pw.current} onChange={setPwField('current')} />
            <PwField placeholder="New password" value={pw.next} onChange={setPwField('next')} />
            <PwField placeholder="Confirm new password" value={pw.confirm} onChange={setPwField('confirm')} />
            <p style={{ fontSize: 12, color: '#aaa', margin: '0 0 14px', lineHeight: 1.5 }}>
              Must be 8+ characters with an uppercase letter, a lowercase letter, and a number.
            </p>
            <button onClick={handleChangePassword} disabled={pwSaving} style={primaryBtn}>
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        )}
      </div>

      {tier !== 'elite' && (
        <div style={{ ...card, background: '#1a1a1d', marginBottom: 20 }}>
          <h2 style={{ color: '#fff', fontSize: 16, fontWeight: 800, margin: '0 0 6px' }}>
            {tier === 'free' ? <>Upgrade to <span style={{ color: '#ff5a1f' }}>Premium</span></> : <>Upgrade to <span style={{ color: '#f5a623' }}>Elite</span></>}
          </h2>
          <p style={{ color: '#b8b8c0', fontSize: 13, margin: '0 0 16px' }}>
            {tier === 'free'
              ? 'Unlock full programs, nutrition tracking and advanced analytics.'
              : 'Get a welcome pack, pro session invites and priority booking.'}
          </p>
          {upgradeMsg && (
            <div style={{ background: '#26262b', border: '1px solid #3a3a40', borderRadius: 12, padding: '14px 16px', marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 14, color: '#fff', fontWeight: 700 }}>🚀 Premium & Elite are coming soon!</p>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#b8b8c0' }}>
                Paid plans launch shortly. Enjoy full access to all free features in the meantime.
              </p>
            </div>
          )}
          <button onClick={() => { setUpgradeMsg(true); setTimeout(() => setUpgradeMsg(false), 4000) }}
            style={{ ...primaryBtn, background: '#ff5a1f', color: '#fff' }}>
            Upgrade Now →
          </button>
        </div>
      )}

      <button onClick={handleSignOut} style={{ ...primaryBtn, background: '#fff0f0', color: '#dc2626', width: '100%' }}>
        Sign Out
      </button>
    </div>
  )
}

const card = { background: '#fff', borderRadius: 16, padding: '22px 24px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }
const input = { width: '100%', padding: '11px 13px', borderRadius: 10, border: '1px solid #e0e0e0', fontSize: 14, boxSizing: 'border-box' }
const primaryBtn = { width: '100%', padding: '12px', background: '#ff5a1f', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: 'pointer' }
const linkBtn = { background: 'none', border: 'none', color: '#ff5a1f', fontWeight: 700, fontSize: 14, cursor: 'pointer', padding: 0 }