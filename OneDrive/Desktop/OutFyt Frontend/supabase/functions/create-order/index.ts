import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type CreateOrderRequest = {
  items: Array<{ productId?: string; id?: string; name?: string; price: number; quantity: number }>;
  totalAmount: number;
  paymentMethod: string;
  pincode?: string | number | null;
  storeId?: string;
  userId?: string;  // Passed from client
  deliveryAddress?: {
    fullAddress?: string;
    latitude?: number;
    longitude?: number;
    label?: string;
  };
};

type RazorpayOrderResponse = {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
  created_at: number;
  notes?: Record<string, string>;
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

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    console.log('Environment check:', { hasUrl: !!supabaseUrl, hasAnonKey: !!supabaseAnonKey, hasServiceKey: !!supabaseServiceRoleKey });

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return json({ error: 'Missing Supabase environment configuration' }, { status: 500 });
    }

    // Use anon key for auth verification
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey ?? '', {
      auth: { persistSession: false },
    });

    // Use service role for database operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false },
    });

    const payload = (await req.json()) as Partial<CreateOrderRequest>;

    // Handle test connection request
    if ((payload as any).testConnection) {
      console.log('Test connection request received');
      return json({ 
        success: true, 
        message: 'Backend connected successfully', 
        version: 'v1.0.0',
        timestamp: new Date().toISOString(),
        project: 'sqtkfyfwrbadfpfxkhzp'
      });
    }

    console.log('Received payload:', { storeId: payload.storeId, totalAmount: payload.totalAmount, paymentMethod: payload.paymentMethod, itemsCount: Array.isArray(payload.items) ? payload.items.length : 0 });

    const totalAmount = typeof payload.totalAmount === 'number' ? payload.totalAmount : NaN;
    const paymentMethod = typeof payload.paymentMethod === 'string' ? payload.paymentMethod : '';
    const items = payload.items;

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      return json({ error: 'Invalid totalAmount' }, { status: 400 });
    }

    if (!paymentMethod.trim()) {
      return json({ error: 'paymentMethod is required' }, { status: 400 });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return json({ error: 'VALIDATION_ERROR: Missing required fields: items' }, { status: 400 });
    }

    // Get JWT from Authorization header and verify
    const authHeader = req.headers.get('Authorization') ?? '';
    const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;

    if (!jwt) {
      return json({ error: 'Missing authorization header' }, { status: 401 });
    }

    // Verify JWT with anon key client
    const {
      data: { user },
      error: userError,
    } = await supabaseAuth.auth.getUser(jwt);

    console.log('Auth result:', { userId: user?.id, error: userError?.message });

    if (userError || !user) {
      return json({ error: 'Invalid JWT', details: userError?.message }, { status: 401 });
    }

    const userId = user.id;

    console.log('Processing order for user:', userId);

    // Validate store exists if storeId provided
    if (payload.storeId) {
      const { data: store, error: storeError } = await supabaseAdmin
        .from('Store')
        .select('id')
        .eq('id', payload.storeId)
        .maybeSingle();

      console.log('Store lookup:', { storeId: payload.storeId, found: !!store, error: storeError?.message });

      if (!store) {
        return json({ error: 'STORE_NOT_FOUND', details: `Store with id ${payload.storeId} not found` }, { status: 400 });
      }
    }

    // Ensure user exists in users table (service role bypasses RLS)
    const { data: upsertedUser, error: userUpsertError } = await supabaseAdmin
      .from('users')
      .upsert({ id: userId }, { onConflict: 'id' })
      .select('id')
      .maybeSingle();
    
    console.log('User upsert result:', { success: !!upsertedUser, error: userUpsertError?.message });

    const { data: insertedOrder, error: insertError } = await supabaseAdmin
      .from('orders')
      .insert({
        user_id: userId,
        store_id: payload.storeId ?? null,
        items: items,
        total_amount: totalAmount,
        payment_method: paymentMethod,
        payment_status: 'pending',
        delivery_address: payload.deliveryAddress?.fullAddress ?? null,
        delivery_latitude: payload.deliveryAddress?.latitude ?? null,
        delivery_longitude: payload.deliveryAddress?.longitude ?? null,
      })
      .select('id')
      .single();

    console.log('Order insert result:', { orderId: insertedOrder?.id, error: insertError?.message });

    if (insertError) {
      return json({ error: insertError.message }, { status: 500 });
    }

    const internalOrderId = insertedOrder?.id;
    if (!internalOrderId) {
      return json({ error: 'Order insert succeeded but no id returned' }, { status: 500 });
    }

    if (paymentMethod === 'cod') {
      return json({ orderId: internalOrderId, paymentUrl: null });
    }

    const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID');
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpayKeyId || !razorpayKeySecret) {
      return json({ error: 'Missing Razorpay credentials' }, { status: 500 });
    }

    const basicAuth = btoa(`${razorpayKeyId}:${razorpayKeySecret}`);
    const amountPaise = Math.round(totalAmount * 100);

    const razorpayRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: internalOrderId,
        notes: {
          internal_order_id: internalOrderId,
        },
      }),
    });

    if (!razorpayRes.ok) {
      const text = await razorpayRes.text();
      return json({ error: `Razorpay order creation failed: ${text}` }, { status: 502 });
    }

    const razorpayOrder = (await razorpayRes.json()) as RazorpayOrderResponse;

    await supabaseAdmin
      .from('orders')
      .update({
        razorpay_order_id: razorpayOrder.id,
      })
      .eq('id', internalOrderId);

    const paymentUrl = `https://api.razorpay.com/v1/checkout/embedded?order_id=${encodeURIComponent(razorpayOrder.id)}`;

    return json({ orderId: internalOrderId, paymentUrl });
  } catch (err: any) {
    console.error('Edge Function error:', err);
    return json({ error: err?.message ?? 'Unknown error', stack: err?.stack }, { status: 500 });
  }
});
