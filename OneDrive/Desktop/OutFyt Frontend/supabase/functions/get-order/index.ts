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

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return json({ error: 'Missing Supabase configuration' }, { status: 500 });
    }

    // Use anon key for auth verification
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey ?? '', {
      auth: { persistSession: false },
    });

    // Admin client with service role (bypasses RLS)
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false },
    });

    // Get JWT from Authorization header
    const authHeader = req.headers.get('Authorization') ?? '';
    const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;

    console.log('Auth header present:', !!authHeader, 'JWT length:', jwt?.length);

    if (!jwt) {
      return json({ error: 'Missing authorization header' }, { status: 401 });
    }

    // Verify JWT using anon key client
    const {
      data: { user },
      error: userError,
    } = await supabaseAuth.auth.getUser(jwt);

    console.log('Auth result:', { userId: user?.id, error: userError?.message });

    if (userError || !user) {
      return json({ error: 'Invalid JWT', details: userError?.message }, { status: 401 });
    }

    const userId = user.id;

    // Parse request body
    const body = await req.json();
    const { orderId } = body;

    if (!orderId) {
      return json({ error: 'orderId is required' }, { status: 400 });
    }

    console.log('Fetching order:', orderId, 'for user:', userId);

    // Fetch order using service role (bypasses RLS)
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderError) {
      console.error('Order fetch error:', orderError);
      return json({ error: orderError.message }, { status: 500 });
    }

    if (!order) {
      return json({ error: 'Order not found' }, { status: 404 });
    }

    // Verify the order belongs to the authenticated user
    if (order.user_id !== userId) {
      console.error('Order user_id mismatch:', { orderUserId: order.user_id, authUserId: userId });
      return json({ error: 'Access denied' }, { status: 403 });
    }

    // Fetch store details if store_id exists
    let store = null;
    if (order.store_id) {
      const { data: storeData } = await supabaseAdmin
        .from('Store')
        .select('id, name, latitude, longitude, address, phone')
        .eq('id', order.store_id)
        .maybeSingle();
      store = storeData;
    }

    console.log('Order fetched successfully:', order.id);
    console.log('Order items:', JSON.stringify(order.items, null, 2));

    return json({
      success: true,
      order: {
        id: order.id,
        status: order.status || 'PENDING',
        totalAmount: order.total_amount,
        paymentMethod: order.payment_method,
        paymentStatus: order.payment_status,
        createdAt: order.created_at,
        items: order.items || [],
        store: store,
        deliveryAddress: order.delivery_address,
        deliveryLatitude: order.delivery_latitude,
        deliveryLongitude: order.delivery_longitude,
        handoverCode: order.handover_code,
        otpCode: order.otp_code,
        orderNumber: order.order_number,
        rider: order.rider_id ? {
          id: order.rider_id,
          name: order.rider_name,
          phone: order.rider_phone,
          latitude: order.rider_latitude,
          longitude: order.rider_longitude,
          vehicleNumber: order.rider_vehicle,
        } : null,
        estimatedDeliveryMinutes: order.estimated_delivery_minutes || 30,
      },
    });
  } catch (err) {
    console.error('Unexpected error:', err);
    return json({ error: 'Internal server error', details: String(err) }, { status: 500 });
  }
});
