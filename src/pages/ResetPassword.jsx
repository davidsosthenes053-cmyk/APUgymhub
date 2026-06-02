import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import Logo from '../components/common/Logo'
import { colors } from '../theme'

function validatePassword(pw) {
  if (pw.length < 8) return 'Password must be at least 8 characters.'
  if (!/[a-z]/.test(pw)) return 'Password must include a lowercase letter.'
  if (!/[A-Z]/.test(pw)) return 'Password must include an uppercase letter.'
  if (!/[0-9]/.test(pw)) return 'Password must include a number.'
  return null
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

export default function ResetPassword() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [validLink, setValidLink] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let settled = false

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        settled = true
        setValidLink(true)
        setReady(true)
      }
    })

    async function checkLink() {
      await new Promise(r => setTimeout(r, 600))
      const { data } = await supabase.auth.getSession()
      if (data.session) {
        settled = true
        setValidLink(true)
        setReady(true)
        return
      }
      const url = new URL(window.location.href)
      const code = url.searchParams.get('code')
      if (code) {
        const { error: exErr } = await supabase.auth.exchangeCodeForSession(code)
        if (!exErr) {
          settled = true
          setValidLink(true)
          setReady(true)
          return
        }
      }
      if (!settled) {
        setValidLink(false)
        setReady(true)
      }
    }
    checkLink()

    return () => sub.subscription.unsubscribe()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const vErr = validatePassword(password)
    if (vErr) return setError(vErr)
    if (password !== confirm) return setError('Passwords do not match.')

    setSaving(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setSaving(false)

    if (updateError) {
      setError(updateError.message)
      return
    }
    setDone(true)
    await supabase.auth.signOut()
    setTimeout(() => navigate('/', { replace: true }), 2500)
  }

  return (
    <div style={wrapper}>
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <Logo size={44} tagline />
        </div>

        {!ready ? (
          <p style={{ textAlign: 'center', color: colors.textMuted }}>Verifying your reset link...</p>
        ) : done ? (
          <>
            <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800, textAlign: 'center' }}>Password updated ✓</h1>
            <p style={{ color: colors.textMuted, fontSize: 14, textAlign: 'center' }}>
              Your password has been changed. Redirecting you to sign in...
            </p>
          </>
        ) : !validLink ? (
          <>
            <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800, textAlign: 'center' }}>Link expired or invalid</h1>
            <p style={{ color: colors.textMuted, fontSize: 14, textAlign: 'center', marginBottom: 20 }}>
              This password reset link is no longer valid. Reset links expire quickly for security. Please request a new one.
            </p>
            <button onClick={() => navigate('/', { replace: true })} style={btn}>Back to Sign In</button>
          </>
        ) : (
          <>
            <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800, textAlign: 'center' }}>Set a new password</h1>
            <p style={{ color: colors.textMuted, margin: '0 0 24px', fontSize: 14, textAlign: 'center' }}>Choose a strong password you'll remember.</p>

            {error && <p style={errorStyle}>{error}</p>}

            <form onSubmit={handleSubmit}>
              <PasswordField placeholder="New password" value={password} onChange={e => setPassword(e.target.value)} required />
              <PasswordField placeholder="Confirm new password" value={confirm} onChange={e => setConfirm(e.target.value)} required />
              <p style={{ fontSize: 12, color: '#aaa', margin: '0 0 14px', lineHeight: 1.5 }}>
                Must be 8+ characters with an uppercase letter, a lowercase letter, and a number.
              </p>
              <button type="submit" disabled={saving}
                style={{ ...btn, cursor: saving ? 'default' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}

const wrapper = { minHeight: '100vh', background: colors.charcoal, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20 }
const card = { width: '100%', maxWidth: 420, background: '#fff', padding: '38px 34px', borderRadius: 20, boxShadow: '0 16px 50px rgba(0,0,0,0.3)' }
const btn = { width: '100%', padding: 14, background: colors.orange, color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 15, marginTop: 4 }
const errorStyle = { background: colors.redSoft, color: colors.red, padding: '11px 14px', borderRadius: 10, marginBottom: 16, fontSize: 13, fontWeight: 600 }