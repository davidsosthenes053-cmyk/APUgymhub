import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/common/Logo'
import { colors } from '../theme'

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

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [resetting, setResetting] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setError(''); setInfo('')
    setLoading(true)

    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', data.user.id)
      .single()

    navigate(profile?.is_admin === true ? '/admin' : '/dashboard', { replace: true })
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
    // On success the browser redirects to Google, so no further code runs here.
  }

  const handleForgotPassword = async () => {
    setError(''); setInfo('')
    if (!email.trim()) {
      setError('Enter your email above first, then tap "Forgot password".')
      return
    }
    setResetting(true)
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setResetting(false)
    setInfo('If an account exists for that email, a password reset link is on its way. Check your inbox (and spam).')
  }

  return (
    <div style={wrapper}>
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <Logo size={44} tagline />
        </div>
        <h1 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 800, textAlign: 'center' }}>Welcome back</h1>
        <p style={{ color: colors.textMuted, margin: '0 0 26px', fontSize: 14, textAlign: 'center' }}>Sign in to continue your training</p>

        {error && <p style={errorStyle}>{error}</p>}
        {info && <p style={infoStyle}>{info}</p>}

        <form onSubmit={handleLogin}>
          <Field type="email" placeholder="APU email, Gmail or iCloud" value={email} onChange={e => setEmail(e.target.value)} required />
          <PasswordField placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />

          <div style={{ textAlign: 'right', marginBottom: 14, marginTop: -4 }}>
            <button type="button" onClick={handleForgotPassword} disabled={resetting}
              style={{ background: 'none', border: 'none', color: colors.orange, fontWeight: 600, fontSize: 13, cursor: resetting ? 'default' : 'pointer', padding: 0 }}>
              {resetting ? 'Sending...' : 'Forgot password?'}
            </button>
          </div>

          <button type="submit" disabled={loading}
            onMouseEnter={e => { if (!loading) e.currentTarget.style.background = colors.orangeDark }}
            onMouseLeave={e => { e.currentTarget.style.background = colors.orange }}
            style={{ ...btn, cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={dividerWrap}>
          <span style={dividerLine} /><span style={dividerText}>or</span><span style={dividerLine} />
        </div>

        <GoogleButton onClick={handleGoogle} loading={googleLoading} />

        <p style={{ marginTop: 22, fontSize: 14, textAlign: 'center', color: colors.textMuted }}>
          Don't have an account? <Link to="/signup" style={{ color: colors.orange, fontWeight: 700, textDecoration: 'none' }}>Sign Up</Link>
        </p>
      </div>
    </div>
  )
}

const wrapper = { minHeight: '100vh', background: colors.charcoal, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20 }
const card = { width: '100%', maxWidth: 420, background: '#fff', padding: '38px 34px', borderRadius: 20, boxShadow: '0 16px 50px rgba(0,0,0,0.3)' }
const btn = { width: '100%', padding: 14, background: colors.orange, color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 15, marginTop: 4 }
const errorStyle = { background: colors.redSoft, color: colors.red, padding: '11px 14px', borderRadius: 10, marginBottom: 16, fontSize: 13, fontWeight: 600 }
const infoStyle = { background: colors.greenSoft, color: colors.green, padding: '11px 14px', borderRadius: 10, marginBottom: 16, fontSize: 13, fontWeight: 600 }
const dividerWrap = { display: 'flex', alignItems: 'center', gap: 12, margin: '18px 0' }
const dividerLine = { flex: 1, height: 1, background: colors.border }
const dividerText = { color: colors.textMuted, fontSize: 13 }