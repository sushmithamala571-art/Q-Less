// Entry point: Vite loads this file first.
// It renders the components, loads data, and handles simple #routes.

import './style.css';
import { navbar } from './components/navbar.js';
import { footer } from './components/footer.js';
import { homePage, initHome } from './pages/home.js';
import { menuPage, initMenu } from './pages/menu.js';
import { ordersPage, initOrders, stopLiveTracking } from './pages/orders.js';
import { checkoutPage, initCheckout } from './pages/checkout.js';
import { adminPage, initAdmin } from './pages/admin.js';
import { loginModalHTML, initLogin, initCurrentUser, hideAuth } from './pages/login.js';
import { cartHTML, initCart, closeCart } from './pages/cart.js';
import { setFoods } from './data/food.js';
import { isSupabaseConfigured, fetchFoodItems } from './services/supabase.js';

// 1. Render the parts that stay on screen.
document.getElementById('navbar-root').innerHTML = navbar();
document.getElementById('footer-root').innerHTML = footer();
document.getElementById('login-root').innerHTML = loginModalHTML();
document.getElementById('cart-root').innerHTML = cartHTML();

// 2. Each hash (#home, #menu, ...) shows one page.
const routes = {
  home: homePage,
  menu: menuPage,
  checkout: checkoutPage,
  orders: ordersPage,
  admin: adminPage,
};

// These ids belong to sections on the homepage, not separate pages.
const homeAnchors = ['categories', 'popular', 'about'];

async function renderPage() {
  // Stop polling when leaving the tracking page.
  stopLiveTracking();

  const hash = location.hash.replace('#', '');
  const isAnchor = homeAnchors.includes(hash);
  const route = isAnchor ? 'home' : hash || 'home';
  const page = routes[route] || homePage;

  document.getElementById('app').innerHTML = page();
  window.scrollTo(0, 0);

  // Wire up only the page that is currently visible.
  if (route === 'home') initHome();
  if (route === 'menu') initMenu();
  if (route === 'checkout') initCheckout();
  if (route === 'orders') await initOrders();
  if (route === 'admin') await initAdmin();

  // Highlight the current link in the navbar.
  document.querySelectorAll('.nav-links a').forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === `#${route}`);
  });

  if (isAnchor) {
    document.getElementById(hash)?.scrollIntoView();
  }
}

// Escape closes whichever popup is open.
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    hideAuth();
    closeCart();
  }
});

async function start() {
  // 3. Restore the saved user and switch on the buttons.
  await initCurrentUser();
  initLogin();
  initCart();

  window.addEventListener('hashchange', renderPage);

  // Paint immediately with the sample list so the page never waits on the network.
  await renderPage();

  // 4. If Supabase is configured, replace the list when the database answers.
  if (!isSupabaseConfigured) {
    console.info('QueueLess: Supabase is not configured. Using sample data and localStorage.');
    return;
  }

  try {
    setFoods(await fetchFoodItems());
    console.info('QueueLess: food loaded from Supabase.');

    const route = location.hash.replace('#', '') || 'home';
    if (route === 'home' || route === 'menu') await renderPage();
  } catch (error) {
    console.warn('QueueLess: using sample food because Supabase read failed.', error);
  }
}

start();
