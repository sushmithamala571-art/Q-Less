// The footer is shown on every page. id="about" is the About link target.

export function footer() {
  return `
    <footer class="site-footer" id="about">
      <div class="container footer-inner">
        <div class="footer-brand">
          <span class="logo-text">Queue<span>Less</span></span>
          <p>Good food, less waiting. Made for college canteens.</p>
        </div>
        <div class="footer-links">
          <a href="#menu">Menu</a>
          <a href="#orders">My Orders</a>
          <a href="#admin">Admin</a>
        </div>
        <p class="footer-note">&copy; 2026 QueueLess. Built with HTML, CSS and JavaScript.</p>
      </div>
    </footer>
  `;
}
