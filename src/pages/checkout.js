import { getCart, clearCart } from './cart.js';
import {
  saveOrder,
  createOrderNumber,
  estimateNewOrder,
  requestReadyAlerts,
} from './orders.js';

// Sample pickup slots. A real app could read these from the canteen.
const PICKUP_SLOTS = [
  'As soon as possible',
  '12:30 PM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
];

export function checkoutPage() {
  const items = getCart();

  if (items.length === 0) {
    return `
      <section class="section page-section">
        <div class="container">
          <div class="empty-state">
            <h3>Your cart is empty</h3>
            <p>Add something tasty before checking out.</p>
            <a class="btn btn-primary" href="#menu">Browse the menu</a>
          </div>
        </div>
      </section>
    `;
  }

  const rows = items
    .map(
      (item) => `
        <div class="checkout-row">
          <div>
            <strong>${item.name}</strong>
            <span>₹${item.price} each</span>
          </div>
          <strong>₹${item.price * item.quantity} · ×${item.quantity}</strong>
        </div>
      `
    )
    .join('');

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const options = PICKUP_SLOTS.map(
    (slot) => `<option value="${slot}">${slot}</option>`
  ).join('');

  return `
    <section class="section page-section">
      <div class="container checkout-layout">
        <div>
          <div class="section-heading">
            <span class="eyebrow">Almost there</span>
            <h2>Checkout</h2>
            <p>Check your items, choose a pickup time and confirm.</p>
          </div>
          <h3 class="checkout-title">Selected food</h3>
          <div class="checkout-list">${rows}</div>
        </div>

        <aside class="checkout-summary">
          <h3>Order summary</h3>
          <div class="summary-row"><span>Items</span><strong>${items.length}</strong></div>
          <div class="summary-row summary-total"><span>Total price</span><strong>₹${total}</strong></div>

          <label class="field">
            <span>Pickup time</span>
            <select id="pickup-time">${options}</select>
          </label>

          <button class="btn btn-primary btn-block" id="confirm-order" type="button">
            Confirm Order
          </button>
          <a class="back-link" href="#menu">&larr; Back to menu</a>
        </aside>
      </div>
    </section>
  `;
}

export function initCheckout() {
  const button = document.getElementById('confirm-order');
  if (!button) return;

  button.addEventListener('click', async () => {
    const items = getCart();
    if (items.length === 0) return;

    // Ask while the click is still happening; browsers require a user gesture.
    requestReadyAlerts();

    button.disabled = true;
    try {
      // Real kitchen load at this moment, not a made-up queue position.
      const eta = await estimateNewOrder(items);
      const now = new Date();

      await saveOrder({
        number: createOrderNumber(), // null with Supabase: the database assigns it
        items,
        total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
        pickupTime: document.getElementById('pickup-time').value,
        status: 'Received',
        eta,
        placedAt: now.toLocaleString(),
        placedAtISO: now.toISOString(),
      });

      clearCart();
      location.hash = '#orders';
    } catch (error) {
      alert('Order could not be placed: ' + error.message);
      button.disabled = false;
    }
  });
}
