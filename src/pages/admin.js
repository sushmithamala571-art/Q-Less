// Admin dashboard for canteen staff.
// With Supabase, access is controlled by the `app_role` in profiles + RLS.
// Without Supabase, it is a demo using orders saved in this browser.

import {
  isSupabaseConfigured,
  fetchMyRole,
  fetchFoodItems,
  foodImageUrl,
  uploadFoodImage,
} from '../services/supabase.js';
import { getCurrentUser, showAuth } from './login.js';
import { loadOrders, getOrders, setOrderStatus } from './orders.js';
import { foods, setFoods } from '../data/food.js';

const STATUSES = ['Received', 'Preparing', 'Ready', 'Picked up'];

export function adminPage() {
  return `
    <section class="section page-section">
      <div class="container">
        <div class="section-heading">
          <span class="eyebrow">Canteen staff</span>
          <h2>Admin dashboard</h2>
          <p>View every order and move it through the preparation steps.</p>
        </div>
        <div id="admin-content"></div>
      </div>
    </section>
  `;
}

function showLoginRequired(box, title, message) {
  box.innerHTML = `
    <div class="empty-state">
      <h3>${title}</h3>
      <p>${message}</p>
      <button class="btn btn-primary" id="admin-login" type="button">Login</button>
    </div>
  `;
  document.getElementById('admin-login')?.addEventListener('click', () => showAuth('login'));
}

function foodImagesHTML() {
  if (foods.length === 0) {
    return '<p class="admin-note">No food loaded yet. Check the Supabase connection.</p>';
  }

  const rows = foods
    .map(
      (food) => `
        <div class="image-upload-row">
          <img src="${foodImageUrl(food)}" alt="" />
          <div class="image-upload-info">
            <strong>${food.name}</strong>
            <span>${food.storagePath ? 'Using Supabase Storage' : 'Using current image'}</span>
            <label class="file-label">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                data-image-input="${food.id}"
              />
            </label>
            <button class="btn btn-outline btn-small" data-image-upload="${food.id}" type="button">
              Upload
            </button>
          </div>
        </div>
      `
    )
    .join('');

  return `
    <div class="admin-images">
      <h2 class="history-title">Food images</h2>
      <p class="admin-note">
        Upload a JPG, PNG or WEBP (max 5 MB). Photos go to the public
        <code>food-images</code> bucket in Supabase Storage.
      </p>
      <div class="image-upload-grid">${rows}</div>
    </div>
  `;
}

function bindImageUploads(box, user) {
  box.querySelectorAll('[data-image-upload]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = Number(button.dataset.imageUpload);
      const input = box.querySelector(`[data-image-input="${id}"]`);
      const file = input?.files?.[0];

      if (!file) {
        alert('Choose an image first.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert('Please choose an image smaller than 5 MB.');
        return;
      }

      button.disabled = true;
      button.textContent = 'Uploading…';
      try {
        await uploadFoodImage(id, file);
        setFoods(await fetchFoodItems());
        renderDashboard(box, user, true);
      } catch (error) {
        alert('Upload failed: ' + error.message);
        button.disabled = false;
        button.textContent = 'Upload';
      }
    });
  });
}

function renderDashboard(box, user, allowImages = false) {
  const orders = getOrders();
  const revenue = orders.reduce((sum, order) => sum + Number(order.total), 0);

  const stats = `
    <div class="admin-stats">
      <div class="stat-card"><strong>${orders.length}</strong><span>Total orders</span></div>
      <div class="stat-card"><strong>₹${revenue}</strong><span>Revenue</span></div>
      ${STATUSES.map(
        (status) => `
          <div class="stat-card">
            <strong>${orders.filter((order) => order.status === status).length}</strong>
            <span>${status}</span>
          </div>
        `
      ).join('')}
    </div>
  `;

  const list = orders.length
    ? orders
        .map(
          (order) => `
            <div class="admin-order">
              <div class="admin-order-head">
                <div>
                  <strong>${order.number}</strong>
                  <span>${order.placedAt}</span>
                </div>
                <div>
                  <strong>₹${order.total}</strong>
                  <span>Pickup: ${order.pickupTime}</span>
                </div>
              </div>

              <div class="admin-items">
                ${order.items
                  .map(
                    (item) => `
                      <div class="track-row">
                        <span>${item.name} × ${item.quantity}</span>
                        <strong>₹${item.price * item.quantity}</strong>
                      </div>
                    `
                  )
                  .join('')}
              </div>

              <label class="field status-field">
                <span>Status</span>
                <select data-order-number="${order.number}">
                  ${STATUSES.map(
                    (status) => `
                      <option value="${status}"${status === order.status ? ' selected' : ''}>
                        ${status}
                      </option>
                    `
                  ).join('')}
                </select>
              </label>
            </div>
          `
        )
        .join('')
    : '<div class="empty-state"><h3>No orders yet</h3><p>New orders will appear here.</p></div>';

  box.innerHTML = `
    <p class="admin-note">
      ${
        isSupabaseConfigured
          ? `Signed in as <strong>${user?.name || 'Staff'}</strong> · Admin access`
          : 'Demo mode: showing orders saved in this browser.'
      }
    </p>
    ${stats}
    <div class="admin-orders">${list}</div>
    ${allowImages ? foodImagesHTML() : ''}
  `;

  if (allowImages) bindImageUploads(box, user);

  box.querySelectorAll('[data-order-number]').forEach((select) => {
    select.addEventListener('change', async () => {
      const order = getOrders().find((item) => item.number === select.dataset.orderNumber);
      if (!order) return;

      select.disabled = true;
      try {
        await setOrderStatus(order, select.value);
        renderDashboard(box, user, allowImages);
      } catch (error) {
        alert('Could not update status: ' + error.message);
        select.disabled = false;
      }
    });
  });
}

export async function initAdmin() {
  const box = document.getElementById('admin-content');
  if (!box) return;

  if (isSupabaseConfigured) {
    const user = getCurrentUser();
    if (!user) {
      showLoginRequired(box, 'Please log in', 'Staff must be logged in to view this page.');
      return;
    }

    const role = await fetchMyRole();
    if (role !== 'admin') {
      box.innerHTML = `
        <div class="empty-state">
          <h3>Admin access required</h3>
          <p>Your account is a student account. Ask a project owner to promote it to admin.</p>
        </div>
      `;
      return;
    }

    // Role checked above, so admin RLS allows reading everyone's orders.
    await loadOrders({ all: true });
    renderDashboard(box, user, true);
    return;
  }

  // No Supabase keys: let the demo dashboard use browser-stored orders.
  await loadOrders();
  renderDashboard(box, null);
}
