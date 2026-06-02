import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createHmac } from 'node:crypto'

Deno.serve(async (req) => {
  try {
    const params = new URLSearchParams(await req.text())
    const id = params.get('billplz[id]') ?? ''
    const paid = params.get('billplz[paid]') ?? 'false'
    const paidAt = params.get('billplz[paid_at]') ?? ''
    const xSignature = params.get('x_signature') ?? ''

    // Verify: billplz keys sorted ascending, each "key+value", joined by "|", HMAC-SHA256
    const source = [`id${id}`, `paid${paid}`, `paid_at${paidAt}`].join('|')
    const expected = createHmac('sha256', Deno.env.get('BILLPLZ_XSIGNATURE_KEY') ?? '')
      .update(source).digest('hex')
    if (expected !== xSignature) return new Response('Invalid signature', { status: 401 })

    if (paid !== 'true') return new Response('OK', { status: 200 })  

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    const { data: payment } = await admin.from('payments').select('*').eq('billplz_bill_id', id).maybeSingle()
    if (!payment) return new Response('OK', { status: 200 })

    await admin.from('payments').update({ status: 'paid', paid_at: paidAt || new Date().toISOString() }).eq('id', payment.id)

    if (payment.purpose === 'membership') {
      const { data: plan } = await admin.from('membership_plans').select('id').eq('tier', payment.reference_id).maybeSingle()
      if (plan) {
        const expires = new Date()
        expires.setMonth(expires.getMonth() + 1)
        await admin.from('user_memberships').update({
          plan_id: plan.id,
          status: 'active',
          expires_at: expires.toISOString(),
          billplz_bill_id: id,
        }).eq('user_id', payment.user_id)
      }
    } else if (payment.purpose === 'merch') {
      await admin.from('merch_orders').update({ payment_status: 'paid' }).eq('id', payment.reference_id)
    }

    return new Response('OK', { status: 200 })
  } catch {
    return new Response('OK', { status: 200 })
  }
})