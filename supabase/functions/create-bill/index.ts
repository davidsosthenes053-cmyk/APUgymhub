import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const { tier, redirectOrigin } = await req.json()

    // Who is calling — verified from their login token
    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } }
    )
    const { data: { user } } = await userClient.auth.getUser()
    if (!user) return json({ error: 'Not authenticated' }, 401)

    // Trusted client for DB + plan lookup
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    const { data: plan } = await admin.from('membership_plans').select('*').eq('tier', tier).maybeSingle()
    if (!plan) return json({ error: 'Invalid plan' }, 400)

    const { data: profile } = await admin.from('profiles').select('full_name').eq('id', user.id).maybeSingle()

    const amountSen = Math.round(Number(plan.price) * 100)             // Billplz amount is in sen
    const base = Deno.env.get('BILLPLZ_BASE_URL') ?? 'https://www.billplz-sandbox.com'
    const callbackUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/billplz-callback`
    const redirectUrl = `${redirectOrigin}/profile?payment=processing`
    const basicAuth = btoa(`${Deno.env.get('BILLPLZ_SECRET_KEY')}:`)  // secret key as username, blank password

    const form = new URLSearchParams({
      collection_id: Deno.env.get('BILLPLZ_COLLECTION_ID') ?? '',
      email: user.email ?? 'member@apugymhub.com',
      name: profile?.full_name ?? 'APUGymHub Member',
      amount: String(amountSen),
      callback_url: callbackUrl,
      redirect_url: redirectUrl,
      description: `APUGymHub ${plan.name ?? tier} membership (1 month)`,
    })

    const res = await fetch(`${base}/api/v3/bills`, {
      method: 'POST',
      headers: { 'Authorization': `Basic ${basicAuth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    })
    const bill = await res.json()
    if (!bill?.url) return json({ error: 'Bill creation failed', detail: bill }, 400)

    await admin.from('payments').insert({
      user_id: user.id,
      purpose: 'membership',
      reference_id: tier,
      amount: Number(plan.price),
      billplz_bill_id: bill.id,
      status: 'pending',
    })

    return json({ url: bill.url })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})