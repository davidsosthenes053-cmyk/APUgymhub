import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// ---- Limits (tune these anytime) ----
const PER_MINUTE_LIMIT = 8       // max messages per user per minute
const PER_DAY_USER_LIMIT = 60    // max messages per user per day
const GLOBAL_DAY_LIMIT = 1500    // hard ceiling on total calls/day (bill protection)
const MAX_MESSAGES = 30          // only keep the last N messages for context
const MAX_TOTAL_CHARS = 8000     // reject oversized payloads

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
    const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
    const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    // 1) AUTH — who is calling? Reject anyone not signed in.
    const authHeader = req.headers.get('Authorization') ?? ''
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ reply: 'Please sign in to use PowerAI.' }, 401)

    // service-role client for usage tracking + trusted profile lookups (bypasses RLS)
    const admin = createClient(SUPABASE_URL, SERVICE_KEY)

    // 2) RATE LIMITS
    const now = Date.now()
    const oneMinAgo = new Date(now - 60_000).toISOString()
    const dayAgo = new Date(now - 86_400_000).toISOString()

    const [{ count: lastMin }, { count: userDay }, { count: globalDay }] = await Promise.all([
      admin.from('ai_usage').select('*', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', oneMinAgo),
      admin.from('ai_usage').select('*', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', dayAgo),
      admin.from('ai_usage').select('*', { count: 'exact', head: true }).gte('created_at', dayAgo),
    ])

    if ((lastMin ?? 0) >= PER_MINUTE_LIMIT)
      return json({ reply: "You're sending messages too fast — please wait a moment and try again." }, 429)
    if ((userDay ?? 0) >= PER_DAY_USER_LIMIT)
      return json({ reply: "You've reached today's PowerAI limit. It resets in 24 hours." }, 429)
    if ((globalDay ?? 0) >= GLOBAL_DAY_LIMIT)
      return json({ reply: 'PowerAI is very busy right now. Please try again later.' }, 429)

    // 3) VALIDATE INPUT
    const body = await req.json()
    let messages = body?.messages
    if (!Array.isArray(messages) || messages.length === 0)
      return json({ reply: 'No message received.' }, 400)
    messages = messages.slice(-MAX_MESSAGES)

    let totalChars = 0
    for (const m of messages) {
      const t = typeof m.content === 'string' ? m.content : (m.content?.[0]?.text ?? '')
      totalChars += t.length
    }
    if (totalChars > MAX_TOTAL_CHARS)
      return json({ reply: 'That message is too long. Please shorten it and try again.' }, 400)

    // 4) DERIVE TIER/NAME/GOAL SERVER-SIDE — never trust the client for premium status
    const { data: profile } = await admin.from('profiles')
      .select('full_name, fitness_goal').eq('id', user.id).maybeSingle()
    const { data: membership } = await admin.from('user_memberships')
      .select('membership_plans(tier)').eq('user_id', user.id).eq('status', 'active')
      .order('id', { ascending: false }).limit(1).maybeSingle()

    const tier = membership?.membership_plans?.tier ?? 'free'
    const isPremium = tier === 'premium' || tier === 'elite'
    const name = profile?.full_name ?? 'Member'
    const goal = profile?.fitness_goal?.replace('_', ' ') ?? 'not set'

    // 5) LOG THIS CALL (counts toward the limits above; logging before the API call
    //    means even failed/abandoned calls count, which blocks retry-spam)
    await admin.from('ai_usage').insert({ user_id: user.id })

    // 6) BUILD PROMPT + CALL GEMINI
    const systemPrompt = `You are PowerAI, the smart gym assistant for APUGymHub — a gym management app at Asia Pacific University (APU) in Malaysia.

You help members with booking sessions (9:30 AM to 9:30 PM, 2-hour slots, max 30 people), navigating the app (Dashboard, Booking, Tracker, Programs, Nutrition, Feedback, Profile, Store), gym rules and etiquette, equipment guidance, and reporting faulty equipment (point them to the Report Equipment tab).

${isPremium
  ? 'This user is a PREMIUM member. Give detailed, personalised workout plans, nutrition advice, exercise technique, and training recommendations tailored to their goal.'
  : 'This user is on the FREE plan. Answer general gym and app questions helpfully. For personalised workout plans and detailed nutrition advice, politely mention these unlock with a Premium upgrade.'}

The user's name is ${name}. Their fitness goal: ${goal}. Tier: ${isPremium ? 'Premium' : 'Free'}.
Keep replies friendly and concise. Use bullet points for steps. Never invent prices or policies you're unsure of.`

    const geminiContents = messages.map((m: any) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: typeof m.content === 'string' ? m.content : m.content?.[0]?.text ?? '' }],
    }))

    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': Deno.env.get('GEMINI_API_KEY') ?? '',
      },
      body: JSON.stringify({
        contents: geminiContents,
        systemInstruction: { parts: [{ text: systemPrompt }] },
        generationConfig: { maxOutputTokens: 1024 },
      }),
    })

    const data = await res.json()
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? 'Sorry, I could not process that. Please try again.'

    return json({ reply })
  } catch {
    return json({ reply: 'Sorry, something went wrong. Please try again.' }, 200)
  }
})