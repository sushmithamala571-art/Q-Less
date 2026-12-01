import { createClient } from '@supabase/supabase-js';

// Vite only exposes variables whose names start with VITE_.
// These are the PUBLIC values from Supabase > Project Settings > API.
// The anon/publishable key is safe in browser code. NEVER put a service_role key here.
const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const supabaseConfig = { url, anonKey };
export const isSupabaseConfigured = Boolean(url && anonKey);

// If keys are missing, the whole app keeps working with localStorage.
export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

function client() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

function toAppUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Student',
  };
}

/* ---------- Student authentication ---------- */

export async function getSupabaseUser() {
  if (!supabase) return null;
  // getSession() reads the saved session locally, so startup stays fast.
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session?.user ? toAppUser(data.session.user) : null;
}

// Used by the Admin page to decide what the logged-in user may see.
export async function fetchMyRole() {
  if (!supabase) return 'student';
  const user = await getSupabaseUser();
  if (!user) return 'student';

  const { data, error } = await client()
    .from('profiles')
    .select('app_role')
    .eq('id', user.id)
    .maybeSingle();

  if (error) return 'student';
  return data?.app_role || 'student';
}

export async function signUpStudent({ email, password, name }) {
  const { data, error } = await client().auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  });
  if (error) throw error;
  return {
    user: data.user ? toAppUser(data.user) : null,
    needsConfirmation: !data.session,
  };
}

export async function signInStudent({ email, password }) {
  const { data, error } = await client().auth.signInWithPassword({ email, password });
  if (error) throw error;
  return toAppUser(data.user);
}

export async function signOutStudent() {
  const { error } = await client().auth.signOut();
  if (error) throw error;
}

/* ---------- Food items ---------- */

export async function fetchFoodItems() {
  const { data, error } = await client()
    .from('food_items')
    .select('id, name, price, category, description, image, storage_path, alt_text, tag')
    .eq('active', true)
    .order('id');

  if (error) throw error;

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    price: Number(row.price),
    category: row.category,
    description: row.description || '',
    image: row.image,
    storagePath: row.storage_path || '',
    alt: row.alt_text || '',
    tag: row.tag || '',
  }));
}

/* ---------- Food photos in Supabase Storage ---------- */

// A food with a storagePath uses its uploaded photo. Everything else (including
// all localStorage demo data) keeps the image URL it had before.
export function foodImageUrl(food) {
  if (isSupabaseConfigured && supabase && food.storagePath) {
    const { data } = supabase.storage.from('food-images').getPublicUrl(food.storagePath);
    return data.publicUrl;
  }
  return food.image;
}

// Called from the Admin dashboard. RLS checks the admin role on both the
// Storage upload and the food_items update, so this is safe in browser code.
export async function uploadFoodImage(foodId, file) {
  const extension = file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `food-${foodId}.${extension}`;

  const { error: uploadError } = await client()
    .storage
    .from('food-images')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (uploadError) throw uploadError;

  const { error: updateError } = await client()
    .from('food_items')
    .update({ storage_path: path })
    .eq('id', foodId);

  if (updateError) throw updateError;
  return path;
}

/* ---------- Orders ---------- */

export async function insertOrder(order) {
  const user = await getSupabaseUser();
  if (!user) throw new Error('Please log in before placing an order.');

  // The database assigns order_number from a sequence, so it is always unique.
  // We never send a number from the browser.
  const { data: orderRow, error: orderError } = await client()
    .from('orders')
    .insert({
      user_id: user.id,
      total: order.total,
      pickup_time: order.pickupTime,
      status: order.status,
      eta: order.eta,
    })
    .select('id, order_number')
    .single();

  if (orderError) throw orderError;

  // Then insert the items that belong to that order.
  const itemRows = order.items.map((item) => ({
    order_id: orderRow.id,
    food_id: item.id ?? null,
    name: item.name,
    price: item.price,
    quantity: item.quantity,
  }));

  const { error: itemsError } = await client().from('order_items').insert(itemRows);
  if (itemsError) throw itemsError;

  return {
    ...order,
    id: orderRow.id,
    number: orderRow.order_number,
    userId: user.id,
  };
}

// all = false -> the student's own orders (RLS also enforces this).
// all = true  -> every order, used only by the checked admin dashboard.
export async function fetchOrders({ all = false } = {}) {
  const user = await getSupabaseUser();
  if (!user) return [];

  let query = client()
    .from('orders')
    .select('id, order_number, total, pickup_time, status, eta, placed_at');

  if (!all) query = query.eq('user_id', user.id);

  const { data: orders, error } = await query.order('placed_at', { ascending: false });

  if (error) throw error;
  if (orders.length === 0) return [];

  const { data: items, error: itemsError } = await client()
    .from('order_items')
    .select('order_id, name, price, quantity')
    .in('order_id', orders.map((order) => order.id));

  if (itemsError) throw itemsError;

  return orders.map((order) => ({
    id: order.id,
    number: order.order_number,
    total: Number(order.total),
    pickupTime: order.pickup_time,
    status: order.status,
    eta: order.eta,
    placedAt: new Date(order.placed_at).toLocaleString(),
    placedAtISO: order.placed_at,
    items: items
      .filter((item) => item.order_id === order.id)
      .map((item) => ({
        name: item.name,
        price: Number(item.price),
        quantity: item.quantity,
      })),
  }));
}

export async function updateOrderStatus(order, nextStatus) {
  const { error } = await client()
    .from('orders')
    .update({ status: nextStatus })
    .eq('id', order.id);

  if (error) throw error;
}
