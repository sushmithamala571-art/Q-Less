// Smart queue maths.
// Only two statuses mean "still in the kitchen", so a Ready order is not ahead.
// Nothing in this file invents a position: every number comes from real orders.

import { isSupabaseConfigured, supabase } from './supabase.js';

export const ACTIVE_STATUSES = ['Received', 'Preparing'];

// A simple rule anyone can follow:
// 5 min baseline + 2 min per item + 2 min for every order already in the queue.
// We show a 5-minute window because cooking is never exact.
export function estimateEta({ ordersAhead = 0, ownItems = 0 }) {
  const minutes = 5 + 2 * ownItems + 2 * ordersAhead;
  return `${minutes}–${minutes + 5} min`;
}

// Used only in localStorage demo mode, from orders saved in this browser.
export function statsFromOrders(order, allOrders) {
  if (!order) return { ordersAhead: 0, kitchenLoad: 0, ownItems: 0 };

  const targetTime = new Date(order.placedAtISO || order.placedAt).getTime();
  const ownItems = (order.items || []).reduce((sum, item) => sum + item.quantity, 0);
  const active = allOrders.filter((item) => ACTIVE_STATUSES.includes(item.status));

  const ordersAhead = active.filter((item) => {
    if (order.id && item.id === order.id) return false;
    const time = new Date(item.placedAtISO || item.placedAt).getTime();
    return Number.isFinite(time) && Number.isFinite(targetTime) && time < targetTime;
  }).length;

  return {
    ordersAhead: ACTIVE_STATUSES.includes(order.status) ? ordersAhead : 0,
    kitchenLoad: active.length,
    ownItems,
  };
}

// Called from checkout, before the new order exists.
// Uses the real number of orders currently being prepared.
export async function fetchKitchenLoad() {
  if (!isSupabaseConfigured) return { activeOrders: 0, itemsWaiting: 0 };

  const { data, error } = await supabase.rpc('get_kitchen_load');
  if (error) throw error;

  const row = Array.isArray(data) ? data[0] : data;
  return {
    activeOrders: Number(row?.active_orders || 0),
    itemsWaiting: Number(row?.items_waiting || 0),
  };
}

// Called from tracking, after the order has been saved and has a real id.
// The SQL function returns no rows at all if the order is not the user's own.
export async function fetchQueueStats(order) {
  if (!isSupabaseConfigured || !order?.id) {
    throw new Error('Queue stats need a saved Supabase order.');
  }

  const { data, error } = await supabase.rpc('get_queue_stats', { p_order_id: order.id });
  if (error) throw error;

  const row = Array.isArray(data) ? data[0] : data;
  return {
    ordersAhead: Number(row?.orders_ahead || 0),
    kitchenLoad: Number(row?.kitchen_load || 0),
    ownItems: Number(row?.item_count || 0),
  };
}
