// Order tracking + smart queue.
// With Supabase: numbers, status, items and queue counts all come from the database.
// Without keys: the same ideas run on orders saved in this browser (clearly labelled demo).

import {
  isSupabaseConfigured,
  insertOrder,
  fetchOrders,
  updateOrderStatus,
} from '../services/supabase.js';
import {
  ACTIVE_STATUSES,
  estimateEta,
  statsFromOrders,
  fetchKitchenLoad,
  fetchQueueStats,
} from '../services/queue.js';

const ORDER_KEY = 'queueless-orders';
const READY_KEY = 'queueless-ready-notified';
const STEPS = ['Received', 'Preparing', 'Ready', 'Picked up'];
const POLL_MS = 8000;

let ordersCache = [];
let queueCache = { ordersAhead: 0, kitchenLoad: 0, ownItems: 0 };
let queueUnavailable = false;
let liveTimer = null;
let refreshing = false;

function getLocalOrders() {
  try {
    return JSON.parse(localStorage.getItem(ORDER_KEY)) || [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders) {
  localStorage.setItem(ORDER_KEY, JSON.stringify(orders));
}

// Newest first, so the tracking card always shows the latest order.
// all = true is only used by the admin page after its role check.
export async function loadOrders({ all = false } = {}) {
  if (isSupabaseConfigured) {
    try {
      ordersCache = await fetchOrders({ all });
    } catch (error) {
      console.warn('QueueLess: could not load orders from Supabase.', error);
      ordersCache = [];
    }
  } else {
    ordersCache = getLocalOrders().slice().reverse();
  }
}

export function getOrders() {
  return ordersCache;
}

export function getLatestOrder() {
  return ordersCache[0] || null;
}

// Supabase uses a database sequence. Local demo mode counts its own saved orders.
export function createOrderNumber() {
  if (isSupabaseConfigured) return null;

  const highest = getLocalOrders().reduce((max, order) => {
    const value = Number(String(order.number).replace(/\D/g, ''));
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 1000);

  return 'QL-' + (highest + 1);
}

// Initial ETA at checkout is based on the real kitchen load at that moment.
// The tracking page recalculates it later as the queue changes.
export async function estimateNewOrder(items) {
  const ownItems = items.reduce((sum, item) => sum + item.quantity, 0);
  let activeOrders;

  if (isSupabaseConfigured) {
    try {
      activeOrders = (await fetchKitchenLoad()).activeOrders;
    } catch (error) {
      console.warn('QueueLess: could not read kitchen load.', error);
      activeOrders = 0;
    }
  } else {
    activeOrders = getLocalOrders().filter((order) => ACTIVE_STATUSES.includes(order.status)).length;
  }

  return estimateEta({ ordersAhead: activeOrders, ownItems });
}

export async function saveOrder(order) {
  if (isSupabaseConfigured) {
    const saved = await insertOrder(order);
    ordersCache.unshift(saved);
    return saved;
  }

  const orders = getLocalOrders();
  orders.push(order);
  writeLocalOrders(orders);
  ordersCache.unshift(order);
  return order;
}

function updateLocalOrder(order, nextStatus) {
  const orders = getLocalOrders().map((saved) =>
    saved.number === order.number ? { ...saved, status: nextStatus } : saved
  );
  writeLocalOrders(orders);
}

// Shared by the student tracking button and the admin dashboard.
export async function setOrderStatus(order, nextStatus) {
  if (isSupabaseConfigured) {
    await updateOrderStatus(order, nextStatus);
  } else {
    updateLocalOrder(order, nextStatus);
  }
  order.status = nextStatus;
}

async function refreshQueueInfo(order) {
  queueUnavailable = false;

  if (!order) {
    queueCache = { ordersAhead: 0, kitchenLoad: 0, ownItems: 0 };
    return;
  }

  if (isSupabaseConfigured && order.id) {
    try {
      queueCache = await fetchQueueStats(order);
      return;
    } catch (error) {
      // Most likely the SQL file has not been re-run yet.
      console.warn('QueueLess: queue counts unavailable.', error);
      queueUnavailable = true;
    }
  }

  queueCache = statsFromOrders(order, getLocalOrders());
}

/* ---------- Ready notifications ---------- */

export async function requestReadyAlerts() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';

  try {
    // Must be called from a click, so checkout calls it before saving.
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

function notifyReady(order) {
  const key = `${order.id || order.number}:${order.number}`;

  let notified = [];
  try {
    notified = JSON.parse(localStorage.getItem(READY_KEY)) || [];
  } catch {
    notified = [];
  }
  if (notified.includes(key)) return; // no repeated pop-ups

  notified.push(key);
  localStorage.setItem(READY_KEY, JSON.stringify(notified.slice(-20)));

  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    new Notification('QueueLess: your order is ready!', {
      body: `${order.number} is waiting at the counter.`,
      tag: key,
    });
  } catch (error) {
    console.warn('QueueLess: could not show notification.', error);
  }
}

/* ---------- Live status ---------- */

export function stopLiveTracking() {
  if (liveTimer) clearInterval(liveTimer);
  liveTimer = null;
}

async function refreshLive() {
  const previous = getLatestOrder();
  if (!previous || previous.status === 'Picked up') {
    stopLiveTracking();
    return;
  }
  if (refreshing) return;
  refreshing = true;

  try {
    await loadOrders();
    const current = getLatestOrder();
    if (!current) return;

    if (current.number === previous.number && current.status === 'Ready' && previous.status !== 'Ready') {
      notifyReady(current);
    }

    await refreshQueueInfo(current);
    renderTracking();
    renderHistory();

    if (current.status === 'Picked up') stopLiveTracking();
  } catch (error) {
    console.warn('QueueLess: live refresh failed.', error);
  } finally {
    refreshing = false;
  }
}

function startLiveTracking() {
  stopLiveTracking();
  if (!isSupabaseConfigured) return; // local demo updates immediately on the same page
  liveTimer = setInterval(refreshLive, POLL_MS);
}

/* ---------- Page ---------- */

export function ordersPage() {
  return `
    <section class="section page-section">
      <div class="container">
        <div class="section-heading">
          <span class="eyebrow">Track your food</span>
          <h2>My Orders</h2>
          <p>Live status, real queue position and an up-to-date preparation estimate.</p>
        </div>
        <div id="tracking-content"></div>
        <div id="order-history" class="history-block"></div>
      </div>
    </section>
  `;
}

async function renderTracking() {
  const box = document.getElementById('tracking-content');
  const order = getLatestOrder();
  if (!box) return;

  if (!order) {
    box.innerHTML = `
      <div class="empty-state">
        <h3>No orders yet</h3>
        <p>Add some food to your cart and place an order to see it here.</p>
        <a class="btn btn-primary" href="#menu">Browse the menu</a>
      </div>
    `;
    return;
  }

  await refreshQueueInfo(order);
  if (!document.body.contains(box)) return; // user navigated away while we waited

  const currentStep = Math.max(0, STEPS.indexOf(order.status));
  const eta = order.status === 'Ready'
    ? 'Ready now'
    : estimateEta({ ordersAhead: queueCache.ordersAhead, ownItems: queueCache.ownItems });

  const items = order.items
    .map(
      (item) => `
        <div class="track-row">
          <span>${item.name} × ${item.quantity}</span>
          <strong>₹${item.price * item.quantity}</strong>
        </div>
      `
    )
    .join('');

  const timeline = STEPS.map(
    (step, index) => `
      <li class="status-step${index <= currentStep ? ' done' : ''}${
        index === currentStep ? ' current' : ''
      }">
        <span class="step-dot" aria-hidden="true"></span>
        <span>${step}</span>
      </li>
    `
  ).join('');

  const queueNote = isSupabaseConfigured
    ? queueUnavailable
      ? 'Queue counts are unavailable. Re-run supabase/schema.sql to enable them.'
      : 'Counted from live orders in Supabase. Refreshed every few seconds.'
    : 'Demo queue: counted from orders saved in this browser only.';

  box.innerHTML = `
    ${order.status === 'Ready'
      ? '<div class="ready-banner">✅ <strong>Your order is ready!</strong> Show your number at the counter.</div>'
      : ''}

    <div class="tracking-card">
      <div class="tracking-top">
        <div>
          <span class="eyebrow">Order number</span>
          <h2 class="order-number">${order.number}</h2>
        </div>
        <span class="status-badge">${order.status}</span>
      </div>

      <div class="track-grid">
        <div>
          <h3>Your items</h3>
          ${items}
          <div class="total-row"><span>Total</span><strong>₹${order.total}</strong></div>
        </div>
        <div>
          <h3>Preparation</h3>
          <p class="eta-label">Estimated time</p>
          <p class="eta-value">${eta}</p>
          <p class="pickup-note">Pickup: ${order.pickupTime}</p>
        </div>
      </div>

      <div class="queue-panel">
        <div class="queue-stat">
          <span>Orders ahead</span>
          <strong>${queueCache.ordersAhead}</strong>
        </div>
        <div class="queue-stat">
          <span>In the kitchen</span>
          <strong>${queueCache.kitchenLoad}</strong>
        </div>
        <div class="queue-stat">
          <span>Your items</span>
          <strong>${queueCache.ownItems}</strong>
        </div>
      </div>
      <p class="queue-note">${queueNote}</p>

      <ol class="status-timeline">${timeline}</ol>

      ${
        'Notification' in window && Notification.permission !== 'granted' && order.status !== 'Picked up'
          ? '<button class="btn btn-outline btn-block" id="enable-alerts" type="button">Enable ready alerts</button>'
          : ''
      }

      ${
        !isSupabaseConfigured && order.status !== 'Picked up'
          ? '<button class="btn btn-outline btn-block" id="advance-status" type="button">Simulate next status &rarr;</button>'
          : ''
      }
    </div>
  `;

  const alertButton = document.getElementById('enable-alerts');
  if (alertButton) {
    alertButton.addEventListener('click', async () => {
      const result = await requestReadyAlerts();
      if (result === 'granted') {
        renderTracking();
      } else {
        alertButton.textContent =
          result === 'denied' ? 'Alerts blocked in browser settings' : 'Alerts not supported here';
      }
    });
  }

  const advanceButton = document.getElementById('advance-status');
  if (advanceButton) {
    advanceButton.addEventListener('click', async () => {
      const nextStatus = STEPS[currentStep + 1];
      if (!nextStatus) return;

      advanceButton.disabled = true;
      try {
        await setOrderStatus(order, nextStatus);
        if (nextStatus === 'Ready') notifyReady(order);
        await renderTracking();
        renderHistory();
      } catch (error) {
        alert('Could not update status: ' + error.message);
        advanceButton.disabled = false;
      }
    });
  }
}

function renderHistory() {
  const box = document.getElementById('order-history');
  const orders = getOrders();
  if (!box) return;

  if (orders.length === 0) {
    box.innerHTML = '';
    return;
  }

  const rows = orders
    .map(
      (order) => `
        <div class="history-row">
          <div>
            <strong>${order.number}</strong>
            <span>${order.placedAt}</span>
          </div>
          <div>
            <strong>₹${order.total}</strong>
            <span>${order.status}</span>
          </div>
        </div>
      `
    )
    .join('');

  box.innerHTML = `<h2 class="history-title">Previous orders</h2><div class="history-list">${rows}</div>`;
}

export async function initOrders() {
  await loadOrders();
  await renderTracking();
  renderHistory();

  // The user may have navigated away while Supabase was loading. Only poll
  // while the tracking card is actually on screen.
  if (document.getElementById('tracking-content')) startLiveTracking();
}
