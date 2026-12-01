// The navigation bar is shown on every page.
// #home, #menu etc. are "routes" handled in main.js.

export function navbar() {
  return `
    <header class="site-header">
      <nav class="navbar container" aria-label="Main navigation">
        <a class="logo" href="#home">
          <span class="logo-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="40" height="40">
              <rect width="48" height="48" rx="14" fill="#F97316" />
              <path d="M10 24h28c0 9-6 15-14 15S10 33 10 24z" fill="#FFF7ED" />
              <path d="M8 24h32" stroke="#FFF7ED" stroke-width="3" stroke-linecap="round" />
              <path
                d="M19 18c-2-3 2-4 0-7M25 18c-2-3 2-4 0-7M31 18c-2-3 2-4 0-7"
                stroke="#FFF7ED"
                stroke-width="2.5"
                fill="none"
                stroke-linecap="round"
              />
            </svg>
          </span>
          <span class="logo-text">Queue<span>Less</span></span>
        </a>

        <div class="nav-links">
          <a href="#home">Home</a>
          <a href="#menu">Menu</a>
          <a href="#orders">My Orders</a>
        </div>

        <div class="nav-actions">
          <span class="user-greeting" id="user-greeting" hidden>
            Hi, <strong id="user-name"></strong>
          </span>
          <button class="logout-btn" id="logout-btn" type="button" hidden>Log out</button>
          <a class="btn btn-outline" id="login-btn" href="#login">Login</a>
          <a class="btn btn-primary" id="signup-btn" href="#signup">Sign Up</a>
          <button class="cart-button" id="cart-btn" type="button" aria-label="Open your order, 0 items">
            <span aria-hidden="true">🛒</span>
            <span class="cart-count" id="cart-count">0</span>
          </button>
        </div>
      </nav>
    </header>
  `;
}
