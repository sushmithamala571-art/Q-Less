import { categories, foods } from '../data/food.js';
import { foodCard } from '../components/foodcard.js';

// Build the filter buttons. "All" is selected when the page first loads.
const filterNames = ['All', ...categories.map((category) => category.name)];

export function menuPage() {
  const filterButtons = filterNames
    .map(
      (name) => `
        <button
          class="filter-chip${name === 'All' ? ' active' : ''}"
          type="button"
          data-filter="${name}"
        >
          ${name}
        </button>
      `
    )
    .join('');

  const foodCards = foods.map(foodCard).join('');

  return `
    <section class="section page-section" id="menu-page">
      <div class="container">
        <div class="section-heading">
          <span class="eyebrow">Full menu</span>
          <h2>What's on today</h2>
          <p>Search by name or pick a category, then add items to your cart.</p>
        </div>

        <div class="menu-tools">
          <label class="search-bar" for="menu-search">
            <span class="search-icon" aria-hidden="true">🔍</span>
            <input
              id="menu-search"
              type="search"
              placeholder="Search food by name..."
              autocomplete="off"
              aria-label="Search food"
            />
          </label>
        </div>

        <div class="filter-bar" role="group" aria-label="Filter by category">
          ${filterButtons}
        </div>

        <div class="food-grid" id="menu-grid">${foodCards}</div>
        <p class="no-results" id="menu-empty" hidden>
          No matching items. Try another search or category.
        </p>
      </div>
    </section>
  `;
}

// Called after the menu HTML is added to the page.
// Search and category filter work together.
export function initMenu() {
  const input = document.getElementById('menu-search');
  const emptyMessage = document.getElementById('menu-empty');
  const cards = [...document.querySelectorAll('#menu-grid .food-card')];
  if (!input || !emptyMessage || cards.length === 0) return;

  let activeCategory = 'All';

  function applyFilters() {
    const term = input.value.trim().toLowerCase();
    let matches = 0;

    cards.forEach((card) => {
      const nameMatches = card.dataset.name.toLowerCase().includes(term);
      const categoryMatches =
        activeCategory === 'All' || card.dataset.category === activeCategory;
      const show = nameMatches && categoryMatches;

      card.hidden = !show;
      if (show) matches += 1;
    });

    emptyMessage.hidden = matches !== 0;
  }

  input.addEventListener('input', applyFilters);

  document.querySelectorAll('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.filter;

      document.querySelectorAll('[data-filter]').forEach((chip) => {
        chip.classList.toggle('active', chip === button);
      });

      applyFilters();
    });
  });
}
