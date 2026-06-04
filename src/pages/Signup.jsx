import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/common/Logo'
import { colors } from '../theme'

const APU_REGEX = /^TP\d{6}@mail\.apu\.edu\.my$/i
const ALLOWED_EXTERNAL = /@gmail\.com$|@icloud\.com$/i

function validateEmail(email) {
  if (APU_REGEX.test(email)) return { valid: true, type: 'apu' }
  if (ALLOWED_EXTERNAL.test(email)) return { valid: true, type: 'external' }
  return { valid: false, type: null }
}

function validatePassword(pw) {
  if (pw.length < 8) return 'Password must be at least 8 characters.'
  if (!/[a-z]/.test(pw)) return 'Password must include a lowercase letter.'
  if (!/[A-Z]/.test(pw)) return 'Password must include an uppercase letter.'
  if (!/[0-9]/.test(pw)) return 'Password must include a number.'
  return null
}

function Field({ style, ...props }) {
  const [focus, setFocus] = useState(false)
  return (
    <input {...props} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
      style={{ width: '100%', padding: '13px 15px', marginBottom: 14, borderRadius: 12, border: `1.5px solid ${focus ? colors.orange : colors.border}`, fontSize: 15, boxSizing: 'border-box', outline: 'none', transition: 'border-color 0.15s', ...style }} />
  )
}

function PasswordField(props) {
  const [focus, setFocus] = useState(false)
  const [show, setShow] = useState(false)
  return (
    <div style={{ position: 'relative', marginBottom: 14 }}>
      <input {...props} type={show ? 'text' : 'password'} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={{ width: '100%', padding: '13px 44px 13px 15px', borderRadius: 12, border: `1.5px solid ${focus ? colors.orange : colors.border}`, fontSize: 15, boxSizing: 'border-box', outline: 'none', transition: 'border-color 0.15s' }} />
      <button type="button" onClick={() => setShow(s => !s)} aria-label="Toggle password"
        style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, padding: 4 }}>
        {show ? '🙈' : '👁️'}
      </button>
    </div>
  )
}

function GoogleButton({ onClick, loading }) {
  return (
    <button type="button" onClick={onClick} disabled={loading}
      onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#f7f7f7' }}
      onMouseLeave={e => { e.currentTarget.style.background = '#fff' }}
      style={{ width: '100%', padding: 13, background: '#fff', color: '#1a1a1d', border: `1.5px solid ${colors.border}`, borderRadius: 12, fontWeight: 600, fontSize: 15, cursor: loading ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: loading ? 0.7 : 1 }}>
      <svg width="18" height="18" viewBox="0 0 18 18"><path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/><path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/><path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/></svg>
      {loading ? 'Connecting...' : 'Continue with Google'}
    </button>
  )
}

export default function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', studentId: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSignup = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    const { valid, type } = validateEmail(form.email)
    if (!valid) return setError('Use your APU email, Gmail, or iCloud.')
    if (type === 'apu' && !form.studentId.match(/^TP\d{6}$/i)) return setError('Student ID must be TPxxxxxx.')
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.')
    const vErr = validatePassword(form.password)
    if (vErr) return setError(vErr)

    setLoading(true)

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          full_name: form.fullName.trim(),
          student_id: type === 'apu' ? form.studentId.toUpperCase() : null,
          user_type: type,
        }
      }
    })

    if (authError) {
      const msg = authError.message?.toLowerCase() ?? ''
      if (msg.includes('already') || msg.includes('registered')) {
        setError('An account with this email already exists. Try signing in instead.')
      } else {
        setError(authError.message)
      }
      setLoading(false)
      return
    }

    if (authData?.user) {
      await supabase.from('profiles').upsert([{
        id: authData.user.id,
        full_name: form.fullName.trim(),
        email: form.email.trim(),
        user_type: type,
        student_id: type === 'apu' ? form.studentId.toUpperCase() : null,
        is_admin: false,
      }], { onConflict: 'id', ignoreDuplicates: true })
    }

    if (!authData?.session) {
      setInfo('Account created! Please check your email to confirm your address, then sign in.')
      setLoading(false)
      return
    }

    navigate('/dashboard')
    setLoading(false)
  }

  const handleGoogle = async () => {
    setError(''); setInfo('')
    setGoogleLoading(true)
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
        data: { user_type: 'external' },
      },
    })
    if (oauthError) {
      setError(oauthError.message)
      setGoogleLoading(false)
    }
  }

  const emailType = validateEmail(form.email)
  const isAPU = emailType.type === 'apu'

  return (
    <div style={wrapper}>
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 22 }}>
          <Logo size={42} tagline />
        </div>
        <h1 style={{ margin: '0 0 6px', fontSize: 23, fontWeight: 800, textAlign: 'center' }}>Create your account</h1>
        <p style={{ color: colors.textMuted, margin: '0 0 24px', fontSize: 14, textAlign: 'center' }}>APU students & external members welcome</p>

        {error && <p style={errorStyle}>{error}</p>}
        {info && <p style={infoStyle}>{info}</p>}

        <form onSubmit={handleSignup}>
          <Field placeholder="Full Name" value={form.fullName} onChange={set('fullName')} required />
          <Field type="email" placeholder="APU email or Gmail / iCloud" value={form.email} onChange={set('email')} required />

          {isAPU && (
            <Field placeholder="Student ID (e.g. TP123456)" value={form.studentId} onChange={set('studentId')} required style={{ borderColor: colors.orange }} />
          )}

          <PasswordField placeholder="Password" value={form.password} onChange={set('password')} required />
          <PasswordField placeholder="Confirm Password" value={form.confirmPassword} onChange={set('confirmPassword')} required />
          <p style={{ fontSize: 12, color: '#aaa', margin: '-4px 0 14px', lineHeight: 1.5 }}>
            Must be 8+ characters with an uppercase letter, a lowercase letter, and a number.
          </p>

          <button type="submit" disabled={loading}
            onMouseEnter={e => { if (!loading) e.currentTarget.style.background = colors.orangeDark }}
            onMouseLeave={e => { e.currentTarget.style.background = colors.orange }}
            style={{ ...btn, cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div style={dividerWrap}>
          <span style={dividerLine} /><span style={dividerText}>or</span><span style={dividerLine} />
        </div>

        <GoogleButton onClick={handleGoogle} loading={googleLoading} />

        <p style={{ marginTop: 20, fontSize: 14, textAlign: 'center', color: colors.textMuted }}>
          Already have an account? <Link to="/" style={{ color: colors.orange, fontWeight: 700, textDecoration: 'none' }}>Sign In</Link>
        </p>
      </div>
    </div>
  )
}

const wrapper = { minHeight: '100vh', background: colors.charcoal, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20 }
const card = { width: '100%', maxWidth: 440, background: '#fff', padding: '34px 34px', borderRadius: 20, boxShadow: '0 16px 50px rgba(0,0,0,0.3)' }
const btn = { width: '100%', padding: 14, background: colors.orange, color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 15, marginTop: 4 }
const errorStyle = { background: colors.redSoft, color: colors.red, padding: '11px 14px', borderRadius: 10, marginBottom: 16, fontSize: 13, fontWeight: 600 }
const infoStyle = { background: colors.greenSoft, color: colors.green, padding: '11px 14px', borderRadius: 10, marginBottom: 16, fontSize: 13, fontWeight: 600 }
const dividerWrap = { display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0' }
const dividerLine = { flex: 1, height: 1, background: colors.border }
const dividerText = { color: colors.textMuted, fontSize: 13 }
