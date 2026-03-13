import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    ...init,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

const toHex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return toHex(sig);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');

    if (!supabaseUrl || !supabaseServiceRoleKey || !webhookSecret) {
      return json({ error: 'Missing environment configuration' }, { status: 500 });
    }

    const signature = req.headers.get('x-razorpay-signature');
    if (!signature) {
      return json({ error: 'Missing x-razorpay-signature' }, { status: 400 });
    }

    const rawBody = await req.text();
    const computed = await hmacSha256Hex(webhookSecret, rawBody);

    if (computed !== signature) {
      return json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(rawBody) as any;
    const eventName = event?.event as string | undefined;

    if (eventName !== 'payment.captured') {
      return json({ ok: true });
    }

    const internalOrderId =
      event?.payload?.payment?.entity?.notes?.internal_order_id
      ?? event?.payload?.order?.entity?.notes?.internal_order_id;

    if (!internalOrderId || typeof internalOrderId !== 'string') {
      return json({ error: 'internal_order_id missing in notes' }, { status: 400 });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false },
    });

    const { error: rpcError } = await supabase.rpc('mark_order_paid', {
      p_order_id: internalOrderId,
    });

    if (rpcError) {
      return json({ error: rpcError.message }, { status: 500 });
    }

    return json({ ok: true });
  } catch (err: any) {
    return json({ error: err?.message ?? 'Unknown error' }, { status: 500 });
  }
});
