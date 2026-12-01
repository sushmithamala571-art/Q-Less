// Cart drawer. "Place Order" sends the user to the checkout page.
// Later, orders will be saved to Supabase instead of localStorage.

const cart = [];
const byId = (id) => document.getElementById(id);

export function cartHTML() {
  return `
    <div class="overlay" id="cart-overlay" hidden></div>

    <aside class="cart-panel" id="cart-panel" hidden aria-label="Your order">
      <div class="cart-header">
        <div>
          <span class="eyebrow">Your order</span>
          <h2>Cart</h2>
        </div>
        <button class="icon-close" id="cart-close" type="button" aria-label="Close cart">×</button>
      </div>
      <div class="cart-items" id="cart-items"></div>
      <div class="cart-bottom">
        <div class="total-row"><span>Total</span><strong id="cart-total">₹0</strong></div>
        <button class="btn btn-primary btn-block" id="place-order" type="button">Place Order</button>
      </div>
    </aside>
  `;
}

// The checkout page needs to read and empty the cart.
export function getCart() {
  return cart.map((item) => ({ ...item }));
}

export function clearCart() {
  cart.length = 0;
  updateCart();
}

export function addToCart(item) {
  // If the item is already in the cart, just increase its quantity.
  const existing = cart.find((entry) => entry.name === item.name);
  if (existing) {
    existing.quantity += 1;
    // Older demo carts may not have an id; fill it in when we learn it.
    if (!existing.id && item.id) existing.id = item.id;
  } else {
    // Keep the food id so Supabase order_items.food_id can be filled correctly.
    cart.push({ id: item.id ?? null, name: item.name, price: item.price, quantity: 1 });
  }
  updateCart();
}

export function openCart() {
  updateCart();
  byId('cart-panel').hidden = false;
  byId('cart-overlay').hidden = false;
  document.body.classList.add('no-scroll');
}

export function closeCart() {
  byId('cart-panel').hidden = true;
  byId('cart-overlay').hidden = true;
  document.body.classList.remove('no-scroll');
}

function updateCart() {
  let count = 0;
  let total = 0;

  for (const item of cart) {
    count += item.quantity;
    total += item.price * item.quantity;
  }

  byId('cart-count').textContent = count;
  byId('cart-btn').setAttribute(
    'aria-label',
    `Open your order, ${count} item${count === 1 ? '' : 's'}`
  );
  byId('cart-total').textContent = '₹' + total;

  if (cart.length === 0) {
    byId('cart-items').innerHTML =
      '<p class="cart-empty">Your cart is empty. Add something tasty!</p>';
    return;
  }

  byId('cart-items').innerHTML = cart
    .map(
      (item, index) => `
        <div class="cart-row">
          <div class="cart-row-info">
            <h3>${item.name}</h3>
            <p>₹${item.price} each</p>
            <button class="remove-btn" type="button" data-index="${index}" data-action="remove">Remove</button>
          </div>
          <div class="quantity">
            <button type="button" data-index="${index}" data-action="minus">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-index="${index}" data-action="plus">+</button>
          </div>
        </div>
      `
    )
    .join('');
}

function placeOrder() {
  if (cart.length === 0) {
    alert('Your cart is empty. Add something first!');
    return;
  }

  // The checkout page reads the cart, then creates the order number.
  closeCart();
  location.hash = '#checkout';
}

export function initCart() {
  byId('cart-btn').addEventListener('click', openCart);
  byId('cart-close').addEventListener('click', closeCart);
  byId('cart-overlay').addEventListener('click', closeCart);
  byId('place-order').addEventListener('click', placeOrder);

  // One listener handles all + / − / Remove buttons inside the cart.
  byId('cart-items').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const index = Number(button.dataset.index);
    const action = button.dataset.action;

    if (action === 'plus') {
      cart[index].quantity += 1;
    } else if (action === 'minus') {
      cart[index].quantity -= 1;
      if (cart[index].quantity === 0) cart.splice(index, 1);
    } else if (action === 'remove') {
      cart.splice(index, 1);
    }

    updateCart();
  });

  // This listener also works for food cards rendered later by other pages.
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-add]');
    if (!button) return;

    const card = button.closest('.food-card');
    addToCart({
      id: Number(button.dataset.add),
      name: card.dataset.name,
      price: Number(card.dataset.price),
    });

    button.textContent = 'Added ✓';
    setTimeout(() => {
      button.textContent = 'Add +';
    }, 900);
  });

  updateCart();
}
