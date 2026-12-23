import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type WebhookPayload = {
  gateway_event_id: string
  event_type: 'payment.success' | 'payment.failed'
  gateway_payment_id: string
  booking_id: string
  amount: number
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as WebhookPayload

    if (!payload.gateway_event_id || !payload.event_type || !payload.booking_id) {
      return NextResponse.json(
        { error: 'Missing required webhook fields' },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    const { data, error } = await supabase.rpc('process_payment_webhook', {
      p_gateway: 'simulated',
      p_gateway_event_id: payload.gateway_event_id,
      p_event_type: payload.event_type,
      p_gateway_payment_id: payload.gateway_payment_id,
      p_booking_id: payload.booking_id,
      p_amount: payload.amount,
      p_payload: payload as unknown as Record<string, unknown>,
    })

    if (error) {
      return NextResponse.json(
        { error: `Webhook processing failed: ${error.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({ result: data })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Webhook error' },
      { status: 500 }
    )
  }
}