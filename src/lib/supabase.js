import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

export async function getUserProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*, user_memberships(*, membership_plans(*))')
    .eq('id', userId)
    .single()
  if (error) throw error
  return data
}

export async function getUserTier(userId) {
  const { data } = await supabase
    .from('user_memberships')
    .select('membership_plans(tier)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()
  return data?.membership_plans?.tier ?? 'free'
}