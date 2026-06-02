import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, getUserProfile } from '../lib/supabase'

const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [tier, setTier] = useState('free')
  const [loading, setLoading] = useState(true)
  const [activeProgram, setActiveProgram] = useState(null)

  async function loadProfile(userId) {
    try {
      const data = await getUserProfile(userId)
      setProfile(data)
      const membership = data?.user_memberships?.[0]
      setTier(membership?.membership_plans?.tier ?? 'free')
    } catch {
      setProfile(null)
    }
  }

  async function loadActiveProgram(userId) {
    if (!userId) return
    const { data } = await supabase
      .from('user_programs')
      .select('*, training_programs(id, title, category, duration_weeks, difficulty)')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle()
    setActiveProgram(data ?? null)
  }

  async function initializeUser(userId) {
    await Promise.all([
      loadProfile(userId),
      loadActiveProgram(userId),
    ])
  }

  useEffect(() => {
    // Get existing session first
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user)
        initializeUser(session.user.id).finally(() => setLoading(false))
      } else {
        setLoading(false)
      }
    })

    // Then listen for future auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        setUser(session.user)
        await initializeUser(session.user.id)
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
        setProfile(null)
        setTier('free')
        setActiveProgram(null)
      } else if (event === 'TOKEN_REFRESHED' && session?.user) {
        // Token refresh — re-fetch active program in case it changed
        await loadActiveProgram(session.user.id)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const isPremium = tier === 'premium' || tier === 'elite'
  const isElite = tier === 'elite'

  return (
    <AuthContext.Provider value={{
      user, profile, tier, isPremium, isElite, loading,
      loadProfile, activeProgram, setActiveProgram, loadActiveProgram
    }}>
      {!loading && children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)