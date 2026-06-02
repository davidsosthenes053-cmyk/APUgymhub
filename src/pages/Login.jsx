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

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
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
    // Always show the same message whether or not the email exists (don't reveal which emails are registered)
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